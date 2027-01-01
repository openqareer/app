//! B787: the employer's application form in a hidden window of the app.
//! Open → read fields → (the candidate answers on our screen) → fill → read
//! back → submit once after the candidate's confirmation → read the outcome.
//! Nothing here answers a CAPTCHA, signs in or alters how the window presents
//! itself; an outcome the board did not state is "unconfirmed", never "sent".
//! Field values are never written to diagnostics.

use crate::ats_attempts::{self, Attempt, Confirmation};
use crate::ats_form_scripts::script;
use crate::ats_model::{
    attempt_result, code_outcome, decode, file_fields_of, form_report, is_id, kinds_of, listed,
    outcome_of, path_code, press_refusal, rejected_fields, rejection_of, submit_refusal,
    validate_code, validate_fill, values_of, CodeRequest, FileFields, FillReport, FillRequest,
    FormReport, OpenRequest, Receipt, ReleaseRequest, SubmitRequest, Values, FILL_RESULTS,
    MAX_CONSENTS,
};
use crate::ats_target::{
    confirmation_sign, is_closed_redirect, is_confirmation, may_follow, navigation_allowed,
    on_target, sent_base, thanks_in_place, thanks_paths, top_level_allowed, AtsTarget, EMPLOYER,
};
use crate::connector_session::{
    append_connector_diagnostic, candidate_store, candidate_store_of, eval_json,
    is_transient_eval_error,
};
use serde_json::{json, Value};
use std::cell::Cell;
use std::collections::BTreeMap;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Mutex;
use std::time::{Duration, SystemTime, UNIX_EPOCH};
use tauri::utils::config::BackgroundThrottlingPolicy;
use tauri::webview::{DownloadEvent, NewWindowResponse};
use tauri::{AppHandle, Manager, Url, WebviewUrl, WebviewWindowBuilder};
use uuid::Uuid;

pub const FORM_WINDOW_LABEL: &str = "connector-ats";
const WINDOW_SIZE: (f64, f64) = (920.0, 720.0);
const READ_WAIT: Duration = Duration::from_secs(45);
/// Reads in a row that find the same fields on a loaded page: boards draw late.
const STEADY_READS: usize = 3;
// A file the board reads, two waits for the page to keep still and a second
// write of what it took away: a long form takes minutes.
const FILL_WAIT: Duration = Duration::from_secs(180);
const OUTCOME_WAIT: Duration = Duration::from_secs(45);
const CODE_BUTTON_WAIT: Duration = Duration::from_secs(3);
const POLL: Duration = Duration::from_millis(500);
const STORE_REMOVE_TRIES: u32 = 10;
/// Keeps the form's cookies apart from the hh.ru and LinkedIn sessions.
const STORE_MASK: [u8; 16] = *b"openqareer-ats-1";

pub(crate) struct Run {
    pub(crate) vacancy_id: String,
    target: AtsTarget,
    /// What the form held right after filling; the candidate confirms these.
    pub(crate) filled: Option<Values>,
    pub(crate) file_fields: FileFields,
    /// Kinds of the fields read, for diagnostics.
    pub(crate) kinds: BTreeMap<String, &'static str>,
    attempt: Option<Uuid>,
    /// The candidate's press reached the page and may still be on its way.
    pressed: bool,
    /// The board asked for a mailed code: the app never presses this form again.
    code_asked: bool,
    /// A typed code is on its way: a second one waits for its answer.
    code_sending: bool,
    /// Fields the page had already marked when the button was pressed.
    invalid_before: Value,
    /// Whether the page already named a sent application before the press.
    counted_before: Value,
}

#[derive(Default)]
pub struct AtsFormState {
    pub(crate) run: Mutex<Option<Run>>,
    /// The board answered this window's vacancy with its list of open ones.
    closed: AtomicBool,
    /// Held while the attempts file is read and written.
    attempts: Mutex<()>,
    /// Opening a form window and erasing its store never overlap.
    store: tokio::sync::Mutex<()>,
}

pub(crate) fn store_identifier(account: [u8; 16]) -> [u8; 16] {
    let mut identifier = account;
    for (slot, mask) in identifier.iter_mut().zip(STORE_MASK) {
        *slot ^= mask;
    }
    identifier
}

fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|elapsed| elapsed.as_millis() as u64)
        .unwrap_or_default()
}

pub(crate) fn note(app: &AppHandle, event: &str, detail: &str) {
    let _ = append_connector_diagnostic(app, "ats-form", event, Some(detail));
}

pub(crate) async fn page(
    app: &AppHandle,
    operation: &str,
    argument: &Value,
) -> Result<Value, String> {
    let window = app
        .get_webview(FORM_WINDOW_LABEL)
        .ok_or("form_window_missing")?;
    let raw = eval_json(&window, &script(operation, argument)?).await?;
    Ok(decode(&raw))
}

/// Repeats a read until `settled` accepts it or the wait runs out; the last
/// answer is returned either way.
pub(crate) async fn poll(
    app: &AppHandle,
    operation: &str,
    argument: &Value,
    wait: Duration,
    settled: impl Fn(&Value) -> bool,
) -> Result<Value, String> {
    let deadline = tokio::time::Instant::now() + wait;
    let mut last = Value::Null;
    loop {
        match page(app, operation, argument).await {
            Ok(value) if settled(&value) => return Ok(value),
            Ok(value) => last = value,
            Err(error) if is_transient_eval_error(&error) => {}
            Err(error) => return Err(error),
        }
        if tokio::time::Instant::now() >= deadline {
            return Ok(last);
        }
        tokio::time::sleep(POLL).await;
    }
}

pub(crate) fn current_target(app: &AppHandle, vacancy_id: &str) -> Result<AtsTarget, String> {
    let state = app.state::<AtsFormState>();
    let run = state.run.lock().map_err(|_| "form_state_unavailable")?;
    run.as_ref()
        .filter(|run| run.vacancy_id == vacancy_id)
        .map(|run| run.target.clone())
        .ok_or_else(|| "form_not_open".to_string())
}

fn window_location(app: &AppHandle) -> Option<Url> {
    app.get_webview(FORM_WINDOW_LABEL)?.url().ok()
}

pub(crate) fn still_on_target(app: &AppHandle, target: &AtsTarget) -> bool {
    window_location(app).is_some_and(|url| on_target(target, url.as_str()))
}

pub fn close_form_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window(FORM_WINDOW_LABEL) {
        let _ = window.destroy();
    }
    if let Ok(mut run) = app.state::<AtsFormState>().run.lock() {
        *run = None;
    }
}

fn attempts_directory(app: &AppHandle) -> Result<PathBuf, String> {
    candidate_store(app).map(|(directory, _)| directory)
}

/// Runs `action` on the bound candidate's attempts file, one caller at a time.
fn with_attempts<T>(
    app: &AppHandle,
    action: impl FnOnce(&std::path::Path) -> Result<T, String>,
) -> Result<T, String> {
    // Before the lock: a change of account holds its own lock and asks for ours.
    let directory = attempts_directory(app)?;
    let state = app.state::<AtsFormState>();
    let _guard = state
        .attempts
        .lock()
        .map_err(|_| "form_state_unavailable")?;
    let _held = ats_attempts::lock(&directory)?;
    action(&directory)
}

fn settle(app: &AppHandle, id: Uuid, outcome: &str, pressed_at_ms: Option<u64>) {
    let confirmation = (outcome == "confirmed").then(|| {
        let shown = receipt(app, outcome, None, Vec::new());
        Confirmation {
            host: shown.host,
            path: shown.path,
            pressed_at_ms,
        }
    });
    let result = with_attempts(app, |directory| {
        ats_attempts::finish(directory, id, attempt_result(outcome), confirmation)
    });
    // An unsettled attempt keeps blocking: the safe side.
    if result.is_err() {
        note(app, "attempt", "result_unrecorded");
    }
}

/// The last attempt for the vacancy, also after a restart of the app.
pub fn read_attempt(app: &AppHandle, vacancy_id: &str) -> Result<Option<Attempt>, String> {
    with_attempts(app, |directory| ats_attempts::latest(directory, vacancy_id))
}

/// Closes the form window and removes its cookies and files for the account.
/// The attempts stay: a candidate who returns must not apply twice.
pub async fn erase_form_store(app: &AppHandle, account_key: &str) -> Result<(), String> {
    let state = app.state::<AtsFormState>();
    let _guard = state.store.lock().await;
    let (directory, account) = candidate_store_of(app, account_key)?;
    let directory = directory.join("ats");
    let bound = candidate_store(app).is_ok_and(|(_, current)| current == account);
    if bound {
        close_form_window(app);
    }
    for _ in 0..STORE_REMOVE_TRIES {
        if app.get_webview(FORM_WINDOW_LABEL).is_none() {
            break;
        }
        tokio::time::sleep(POLL).await;
    }
    #[cfg(target_os = "macos")]
    {
        let stores = app
            .fetch_data_store_identifiers()
            .await
            .map_err(|_| "form_store_unavailable")?;
        for tunnelled in [false, true] {
            let identifier = crate::ats_route::window_store(store_identifier(account), tunnelled);
            if stores.contains(&identifier) {
                app.remove_data_store(identifier)
                    .await
                    .map_err(|_| "form_store_not_erased")?;
            }
        }
    }
    #[cfg(not(target_os = "macos"))]
    let _ = account;
    remove_directory(&directory).await
}

/// WebView2 releases the folder a little after its window is gone.
async fn remove_directory(directory: &std::path::Path) -> Result<(), String> {
    for _ in 0..STORE_REMOVE_TRIES {
        match std::fs::remove_dir_all(directory) {
            Ok(()) => return Ok(()),
            Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(()),
            Err(_) => tokio::time::sleep(POLL).await,
        }
    }
    Err("form_store_not_erased".to_string())
}

/// Erasing for the candidate who is signed in now.
pub async fn erase_bound_form_store(app: &AppHandle) -> Result<(), String> {
    let key = crate::connector_session::bound_account_key(app)?;
    let erased = erase_form_store(app, &key).await;
    note(app, "erase", if erased.is_ok() { "done" } else { "failed" });
    erased
}

/// The candidate's press was made on the open form.
fn pressed(app: &AppHandle) -> bool {
    app.state::<AtsFormState>()
        .run
        .lock()
        .is_ok_and(|run| run.as_ref().is_some_and(|run| run.pressed))
}

fn set_pressed(app: &AppHandle, pressed: bool) {
    if let Ok(mut run) = app.state::<AtsFormState>().run.lock() {
        if let Some(run) = run.as_mut() {
            run.pressed = pressed;
        }
    }
}

fn build_window(app: &AppHandle, target: &AtsTarget, tunnelled: bool) -> Result<(), String> {
    let (directory, account) = candidate_store(app)?;
    let directory = directory.join("ats");
    std::fs::create_dir_all(&directory).map_err(|_| "form_store_unavailable")?;
    let url = crate::ats_boards::window_url(target).ok_or("ats_address_invalid")?;
    let allowed = target.clone();
    let top_level = target.clone();
    let asking = app.clone();
    let mut builder = WebviewWindowBuilder::new(app, FORM_WINDOW_LABEL, WebviewUrl::External(url));
    if tunnelled {
        builder = builder.proxy_url(crate::ats_route::window_proxy().ok_or("page_not_loaded")?);
    }
    let window = builder
        .title("OpenQareer")
        .inner_size(WINDOW_SIZE.0, WINDOW_SIZE.1)
        .visible(false)
        .focused(false)
        .skip_taskbar(true)
        // A hidden WKWebView keeps its timers only with this policy (B157).
        .background_throttling(BackgroundThrottlingPolicy::Disabled)
        .on_navigation(move |next| {
            if is_closed_redirect(&allowed, next.as_str()) {
                let state = asking.state::<AtsFormState>();
                state.closed.store(true, Ordering::SeqCst);
            }
            navigation_allowed(&allowed, next.as_str())
                || may_follow(&allowed, next.as_str(), pressed(&asking))
        })
        .on_page_load(move |window, payload| {
            let url = payload.url().as_str();
            let app = window.app_handle();
            // The engine's own page of a failed load: the read names it.
            if url.starts_with("chrome-error:") {
                return;
            }
            if !top_level_allowed(&top_level, url) && !may_follow(&top_level, url, pressed(app)) {
                note(window.app_handle(), "top_level", "refused");
                let _ = window.destroy();
            }
        })
        .on_new_window(|_, _| NewWindowResponse::Deny)
        .on_download(|_, event| !matches!(event, DownloadEvent::Requested { .. }))
        .data_directory(directory)
        .data_store_identifier(crate::ats_route::window_store(
            store_identifier(account),
            tunnelled,
        ))
        .build()
        .map_err(|_| "form_window_build_failed".to_string())?;
    let closing = app.clone();
    window.on_window_event(move |event| {
        if matches!(event, tauri::WindowEvent::Destroyed) {
            let app = closing.clone();
            tauri::async_runtime::spawn(async move {
                // A window that replaces this one keeps the tunnel.
                tokio::time::sleep(Duration::from_secs(2)).await;
                let state = app.state::<AtsFormState>();
                let _guard = state.store.lock().await;
                if app.get_webview_window(FORM_WINDOW_LABEL).is_none() {
                    crate::ats_route::release(&app).await;
                }
            });
        }
    });
    Ok(())
}

pub async fn open_form(app: &AppHandle, request: OpenRequest) -> Result<FormReport, String> {
    if !is_id(&request.vacancy_id) {
        return Err("ats_open_invalid".to_string());
    }
    let state = app.state::<AtsFormState>();
    let target;
    {
        let _guard = state.store.lock().await;
        close_form_window(app);
        // The route is chosen here, once, and holds until this window is gone.
        crate::ats_route::prepare(app, &request.url, &request.route).await?;
        target = crate::ats_embed::target(&request.url, request.board.as_deref()).await?;
        let address = crate::ats_boards::window_url(&target).ok_or("ats_address_invalid")?;
        let tunnelled = crate::ats_route::prepare(app, address.as_str(), &request.route).await?;
        state.closed.store(false, Ordering::SeqCst);
        build_window(app, &target, tunnelled)?;
        let mut run = state.run.lock().map_err(|_| "form_state_unavailable")?;
        *run = Some(Run {
            vacancy_id: request.vacancy_id,
            target: target.clone(),
            filled: None,
            file_fields: FileFields::new(),
            kinds: BTreeMap::new(),
            attempt: None,
            pressed: false,
            code_asked: false,
            code_sending: false,
            invalid_before: Value::Null,
            counted_before: Value::Null,
        });
    }
    read_page(app, &target).await
}

/// The page as it is now: an answer may have brought new questions onto it.
pub async fn read_form(app: &AppHandle, vacancy_id: &str) -> Result<FormReport, String> {
    let target = current_target(app, vacancy_id)?;
    if !still_on_target(app, &target) {
        return Err("off_target".to_string());
    }
    read_page(app, &target).await
}

/// A page whose load never ends is taken by its steady form alone after this.
const LOAD_WAIT: Duration = Duration::from_secs(15);

/// Says when the page has stopped drawing its form.
#[derive(Default)]
pub(crate) struct Steady {
    fields: Cell<usize>,
    reads: Cell<usize>,
}

impl Steady {
    pub(crate) fn settled(&self, form: &Value, waited: Duration) -> bool {
        if form["state"] == "vacancy_closed" {
            self.reads.set(self.reads.get() + 1);
            return self.reads.get() >= STEADY_READS;
        }
        // A page still drawing its form may refuse the second look at its address.
        if form["refused"] == true && waited >= LOAD_WAIT {
            return true;
        }
        let fields = form["fields"].as_array().map_or(0, Vec::len);
        let loaded = form["loaded"] == true || waited >= LOAD_WAIT;
        let same = fields > 0 && fields == self.fields.get() && loaded;
        self.reads.set(if same { self.reads.get() + 1 } else { 0 });
        self.fields.set(fields);
        form["state"] == "ready"
            && (form["submitButtons"] == 1 || form["step"] == "next")
            && self.reads.get() >= STEADY_READS
    }
}

/// The site did not open: the wait ran out on a page still on its way, the site
/// refused, or no answer came and the window shows an empty page of no host
/// (WebView2 shows its own error page there).
fn not_loaded(form: &Value) -> bool {
    match form["state"].as_str() {
        None => true,
        Some("form_missing") => {
            form["loaded"] != true
                || form["refused"] == true
                || form["host"] == ""
                || form["host"] == "chromewebdata"
        }
        Some(_) => false,
    }
}

async fn read_page(app: &AppHandle, target: &AtsTarget) -> Result<FormReport, String> {
    let steady = Steady::default();
    let opened = tokio::time::Instant::now();
    let closed = &app.state::<AtsFormState>().inner().closed;
    let form = poll(app, "read", &place_of(&target), READ_WAIT, move |value| {
        closed.load(Ordering::SeqCst) || steady.settled(value, opened.elapsed())
    })
    .await;
    if closed.load(Ordering::SeqCst) {
        note(app, "read", &format!("{}_vacancy_closed", target.adapter));
        let host = Url::parse(&target.entry_url)
            .ok()
            .and_then(|url| url.host_str().map(str::to_string));
        let report = json!({ "state": "vacancy_closed", "host": host });
        return Ok(form_report(target, report, true));
    }
    let form = form?;
    if not_loaded(&form) {
        note(app, "read", &format!("{}_page_not_loaded", target.adapter));
        return Err("page_not_loaded".to_string());
    }
    if let Some(run) = app
        .state::<AtsFormState>()
        .run
        .lock()
        .map_err(|_| "form_state_unavailable")?
        .as_mut()
    {
        run.file_fields = file_fields_of(&form);
        run.kinds = kinds_of(&form);
    }
    let fields = kinds_of(&form).len();
    let form = crate::ats_steps::with_menus(app, form).await;
    let report = form_report(target, form, still_on_target(app, target));
    for (event, detail) in crate::ats_steps::unnamed_notes(&report.form) {
        note(app, event, &detail);
    }
    let detail = format!("{}_{}_fields{fields}", target.adapter, report.state);
    note(app, "read", &detail);
    Ok(report)
}

pub async fn fill_form(app: &AppHandle, request: FillRequest) -> Result<FillReport, String> {
    let target = current_target(app, &request.vacancy_id)?;
    let (file_fields, kinds) = app
        .state::<AtsFormState>()
        .run
        .lock()
        .map_err(|_| "form_state_unavailable")?
        .as_ref()
        .map(|run| (run.file_fields.clone(), run.kinds.clone()))
        .unwrap_or_default();
    validate_fill(&request, &file_fields)?;
    if !still_on_target(app, &target) {
        return Err("off_target".to_string());
    }
    page(app, "fill", &json!({ "entries": request.entries })).await?;
    let job = poll(app, "job", &Value::Null, FILL_WAIT, |value| {
        value["done"] == true
    })
    .await?;
    if job["done"] != true {
        return Err("fill_timeout".to_string());
    }
    let values = values_of(&page(app, "snapshot", &Value::Null).await?);
    let results: BTreeMap<String, String> = request
        .entries
        .iter()
        .map(|entry| {
            let result = listed(
                job["results"][&entry.key].as_str(),
                FILL_RESULTS,
                "fill_failed",
            );
            (entry.key.clone(), result.to_string())
        })
        .collect();
    let state = app.state::<AtsFormState>();
    if let Some(run) = state
        .run
        .lock()
        .map_err(|_| "form_state_unavailable")?
        .as_mut()
    {
        run.filled = Some(values.clone());
    }
    note(app, "fill", &format!("fields{}", results.len()));
    for (event, detail) in crate::ats_steps::section_notes(&job["section"]) {
        note(app, event, &detail);
    }
    for rejected in rejected_fields(&request.entries, &results, &values, &kinds) {
        note(app, "fill_rejected", &rejected.0);
        note(
            app,
            "fill_rejected_key",
            &crate::ats_steps::key_code(&rejected.1),
        );
    }
    Ok(FillReport { results, values })
}

fn receipt(app: &AppHandle, outcome: &str, reason: Option<&str>, keys: Vec<String>) -> Receipt {
    let location = window_location(app);
    Receipt {
        outcome: outcome.to_string(),
        reason: reason.map(str::to_string),
        host: location
            .as_ref()
            .and_then(|url| url.host_str())
            .unwrap_or_default()
            .to_string(),
        path: location
            .map(|url| url.path().to_string())
            .unwrap_or_default(),
        pressed_at_ms: None,
        field_keys: keys,
        invalid_keys: Vec::new(),
    }
}

async fn read_outcome(
    app: &AppHandle,
    target: &AtsTarget,
    wait: Duration,
    code_sent: bool,
) -> (&'static str, Vec<String>) {
    let (invalid_before, counted_before) = app
        .state::<AtsFormState>()
        .run
        .lock()
        .ok()
        .and_then(|run| {
            run.as_ref()
                .map(|run| (run.invalid_before.clone(), run.counted_before.clone()))
        })
        .unwrap_or_default();
    let argument = json!({
        "confirmationPath": target.confirmation_path,
        "thanks": target.adapter,
        "thanksPaths": thanks_paths(target),
        "sentBase": sent_base(target),
        "invalidBefore": invalid_before,
        "countedBefore": counted_before,
        "codeSent": code_sent,
    });
    let last = poll(app, "outcome", &argument, wait, |value| {
        matches!(
            value["state"].as_str(),
            Some("confirmed" | "invalid" | "captcha" | "code" | "code_wrong" | "code_expired")
        )
    })
    .await
    .unwrap_or(Value::Null);
    let confirmed = window_location(app).is_some_and(|url| {
        is_confirmation(target, url.as_str()) || thanks_in_place(target, url.as_str())
    });
    if !confirmed && !still_on_target(app, target) {
        return ("unconfirmed", Vec::new());
    }
    outcome_of(&last, confirmed)
}

/// Where the board left the window when it did not confirm: the path alone.
fn note_outcome(app: &AppHandle, event: &str, target: &AtsTarget, outcome: &str) {
    note(app, event, &format!("{}_{outcome}", target.adapter));
    if outcome == "confirmed" {
        let sign = window_location(app).and_then(|url| confirmation_sign(target, url.as_str()));
        note(app, "confirmed_by", sign.as_deref().unwrap_or("none"));
    }
    if outcome == "unconfirmed" {
        let path = window_location(app).map(|url| path_code(url.path()));
        note(app, "unconfirmed_path", path.as_deref().unwrap_or("none"));
    }
}

/// Where the page must be at the moment of the press; the page checks it itself.
pub(crate) fn place_of(target: &AtsTarget) -> Value {
    let entry = Url::parse(&target.entry_url).ok();
    let path = entry.as_ref().map(|url| url.path()).unwrap_or_default();
    let query: BTreeMap<String, String> = entry
        .iter()
        .flat_map(|url| url.query_pairs().into_owned())
        .collect();
    json!({
        "hosts": target.hosts,
        "path": path,
        "query": query,
        "generic": target.adapter == EMPLOYER,
    })
}

pub async fn submit_form(app: &AppHandle, request: SubmitRequest) -> Result<Receipt, String> {
    let target = current_target(app, &request.vacancy_id)?;
    if !still_on_target(app, &target) {
        return Ok(receipt(
            app,
            "not_submitted",
            Some("off_target"),
            Vec::new(),
        ));
    }
    let second = values_of(&page(app, "snapshot", &Value::Null).await?);
    let keys: Vec<String> = second.keys().cloned().collect();
    let refused = begin_attempt(app, &request, &target, &second)?;
    if let Some(reason) = refused {
        return Ok(receipt(app, "not_submitted", Some(reason), keys));
    }
    let attempt = request.attempt_id;
    // The page may have moved on while the values were read and recorded.
    if !still_on_target(app, &target) {
        settle(app, attempt, "not_submitted", None);
        return Ok(receipt(app, "not_submitted", Some("off_target"), keys));
    }
    // Set before the click: its navigation asks for leave at once.
    set_pressed(app, true);
    let press = page(app, "submit", &place_of(&target)).await.ok();
    if let Some(reason) = press_refusal(press.as_ref()) {
        set_pressed(app, reason == "press_unknown");
        let outcome = match reason {
            "press_unknown" => "unconfirmed",
            "captcha" => "captcha",
            _ => "not_submitted",
        };
        // A check shown before the press means there was no press.
        let held = if reason == "captcha" {
            "not_submitted"
        } else {
            outcome
        };
        settle(app, attempt, held, None);
        note(app, "submit", &format!("{}_{reason}", target.adapter));
        return Ok(receipt(app, outcome, Some(reason), keys));
    }
    let pressed_at_ms = now_ms();
    if let Some(press) = press {
        keep_before_press(app, &press, false);
    }
    let (read, invalid_keys) = read_outcome(app, &target, OUTCOME_WAIT, false).await;
    let outcome = if read == "rejected" {
        let after = page(app, "snapshot", &Value::Null).await.ok();
        rejection_of(
            &second,
            after.as_ref().map(values_of).as_ref(),
            &invalid_keys,
        )
    } else {
        read
    };
    // A rejected form stays on its page: the window keeps to it again.
    set_pressed(app, outcome != "rejected");
    if outcome == "code" {
        if let Some(run) = app
            .state::<AtsFormState>()
            .run
            .lock()
            .map_err(|_| "form_state_unavailable")?
            .as_mut()
        {
            run.code_asked = true;
        }
    }
    settle(app, attempt, outcome, Some(pressed_at_ms));
    note_outcome(app, "submit", &target, outcome);
    Ok(Receipt {
        pressed_at_ms: Some(pressed_at_ms),
        invalid_keys,
        ..receipt(app, outcome, None, keys)
    })
}

/// The refusal check and the record on disk are one step: two calls cannot both
/// press, and no press happens without a record.
fn begin_attempt(
    app: &AppHandle,
    request: &SubmitRequest,
    target: &AtsTarget,
    second: &Values,
) -> Result<Option<&'static str>, String> {
    if request.consent_ids.len() > MAX_CONSENTS {
        return Err("ats_submit_invalid".to_string());
    }
    let state = app.state::<AtsFormState>();
    with_attempts(app, |directory| {
        let mut run = state.run.lock().map_err(|_| "form_state_unavailable")?;
        let already = run.as_ref().is_some_and(|run| run.code_asked)
            || ats_attempts::is_blocked(directory, &request.vacancy_id, &target.entry_url)?;
        let first = run.as_ref().and_then(|run| run.filled.as_ref());
        if let Some(reason) = submit_refusal(request, first, second, already) {
            return Ok(Some(reason));
        }
        let attempt = Attempt {
            id: request.attempt_id,
            vacancy_id: request.vacancy_id.clone(),
            entry_url: target.entry_url.clone(),
            started_at_ms: now_ms(),
            consent_ids: request.consent_ids.clone(),
            result: None,
            confirmation: None,
            released_at_ms: None,
        };
        match ats_attempts::begin(directory, attempt) {
            Ok(()) => {}
            Err(reason) if reason == "already_submitted" => return Ok(Some("already_submitted")),
            Err(_) => return Ok(Some("attempt_unrecorded")),
        }
        if let Some(run) = run.as_mut() {
            run.attempt = Some(request.attempt_id);
        }
        Ok(None)
    })
    .or_else(|error| match error.as_str() {
        "attempts_locked" => Ok(Some("attempt_unrecorded")),
        _ => Err(error),
    })
}

/// The press made in the window that is still open for this vacancy.
fn pressed_attempt(app: &AppHandle, vacancy_id: &str) -> Result<Uuid, String> {
    current_target(app, vacancy_id)?;
    if app.get_webview_window(FORM_WINDOW_LABEL).is_none() {
        return Err("form_not_open".to_string());
    }
    let state = app.state::<AtsFormState>();
    let run = state.run.lock().map_err(|_| "form_state_unavailable")?;
    run.as_ref()
        .and_then(|run| run.attempt)
        .ok_or_else(|| "form_not_pressed".to_string())
}

/// A later look at the same window, e.g. after the candidate passed a check in it.
pub async fn read_form_outcome(app: &AppHandle, vacancy_id: &str) -> Result<Receipt, String> {
    let target = current_target(app, vacancy_id)?;
    let attempt = pressed_attempt(app, vacancy_id)?;
    let (outcome, invalid_keys) = read_outcome(app, &target, POLL, false).await;
    if outcome == "confirmed" {
        settle(app, attempt, outcome, None);
        note_outcome(app, "later_outcome", &target, outcome);
    }
    Ok(Receipt {
        invalid_keys,
        ..receipt(app, outcome, None, Vec::new())
    })
}

/// Takes the one place a typed code has; `false` — another is on its way.
fn take_code_turn(app: &AppHandle) -> Result<bool, String> {
    let state = app.state::<AtsFormState>();
    let mut run = state.run.lock().map_err(|_| "form_state_unavailable")?;
    let run = run.as_mut().ok_or("form_not_open")?;
    if !run.code_asked {
        return Err("code_not_asked".to_string());
    }
    Ok(!std::mem::replace(&mut run.code_sending, true))
}

fn end_code_turn(app: &AppHandle) {
    if let Ok(mut run) = app.state::<AtsFormState>().run.lock() {
        if let Some(run) = run.as_mut() {
            run.code_sending = false;
        }
    }
}

/// The board turns its button on after the last sign of the code.
async fn press_code(app: &AppHandle, target: &AtsTarget) -> Option<Value> {
    let deadline = tokio::time::Instant::now() + CODE_BUTTON_WAIT;
    loop {
        // A lost answer may hide a press: it is never asked for again.
        let press = page(app, "code_submit", &place_of(target)).await.ok()?;
        let off = press["state"] == "submit_disabled";
        if !off || tokio::time::Instant::now() >= deadline {
            return Some(press);
        }
        tokio::time::sleep(POLL).await;
    }
}

async fn send_code(
    app: &AppHandle,
    target: &AtsTarget,
    attempt: Uuid,
    code: &str,
) -> Result<Receipt, String> {
    // From here the application may leave, so the attempt blocks a new one.
    with_attempts(app, |directory| {
        let result = ats_attempts::AttemptResult::Unconfirmed;
        ats_attempts::finish(directory, attempt, result, None)
    })
    .map_err(|_| "attempt_unrecorded")?;
    let mut argument = place_of(target);
    argument["code"] = Value::from(code);
    let filled = page(app, "code_fill", &argument).await.ok();
    drop(argument);
    let press = match filled {
        Some(filled) if filled["state"] == "filled" => press_code(app, target).await,
        Some(refused) => Some(refused),
        None => Some(json!({ "state": "code_refused" })),
    };
    if let Some(reason) = press_refusal(press.as_ref()).filter(|reason| *reason != "press_unknown")
    {
        settle(app, attempt, "not_submitted", None);
        note(app, "code", reason);
        let outcome = if reason == "captcha" {
            "captcha"
        } else {
            "not_submitted"
        };
        return Ok(receipt(app, outcome, Some(reason), Vec::new()));
    }
    let pressed_at_ms = now_ms();
    let (read, _) = read_outcome(app, target, OUTCOME_WAIT, true).await;
    let (outcome, reason) = code_outcome(read);
    settle(app, attempt, outcome, Some(pressed_at_ms));
    note_outcome(app, "code", target, outcome);
    let shown = Receipt {
        pressed_at_ms: Some(pressed_at_ms),
        ..receipt(app, outcome, reason, Vec::new())
    };
    // This form takes no other code: a new application starts from a new window.
    if reason == Some("code_expired") {
        close_form_window(app);
    }
    Ok(shown)
}

/// Carries the code the candidate typed in the app into the open form and presses
/// its button once. Called only for the candidate's own press; the code is kept nowhere.
pub async fn submit_code(app: &AppHandle, request: CodeRequest) -> Result<Receipt, String> {
    validate_code(&request)?;
    let attempt = pressed_attempt(app, &request.vacancy_id)?;
    let target = current_target(app, &request.vacancy_id)?;
    if !still_on_target(app, &target) {
        return Err("off_target".to_string());
    }
    if !take_code_turn(app)? {
        return Err("code_busy".to_string());
    }
    let sent = send_code(app, &target, attempt, &request.code).await;
    end_code_turn(app);
    sent
}

/// The candidate states that the earlier application did not leave. Refused while
/// its window is open: there the outcome is read, not stated.
pub fn release_attempt(app: &AppHandle, request: ReleaseRequest) -> Result<(), String> {
    if !request.confirmed || !is_id(&request.vacancy_id) {
        return Err("not_confirmed".to_string());
    }
    if pressed_attempt(app, &request.vacancy_id).is_ok() {
        return Err("form_open".to_string());
    }
    with_attempts(app, |directory| {
        ats_attempts::release(directory, &request.vacancy_id, now_ms())
    })?;
    note(app, "attempt", "released");
    Ok(())
}

/// What the page showed before the press: the outcome is read against it.
fn keep_before_press(app: &AppHandle, seen: &Value, by_candidate: bool) {
    if let Ok(mut run) = app.state::<AtsFormState>().run.lock() {
        if let Some(run) = run.as_mut() {
            take_baseline(
                &mut run.invalid_before,
                &mut run.counted_before,
                seen,
                by_candidate,
            );
        }
    }
}

/// Handing the window over never replaces what was seen before our own press:
/// after a reload the page already carries the board's marks on that answer.
fn take_baseline(invalid: &mut Value, counted: &mut Value, seen: &Value, by_candidate: bool) {
    if !seen["countedBefore"].is_boolean() || (by_candidate && !counted.is_null()) {
        return;
    }
    *invalid = seen["invalidBefore"].clone();
    *counted = seen["countedBefore"].clone();
}

/// Puts the form window on screen. Called only for the candidate's own press.
/// From here the candidate may send the form, so the attempt blocks a new one.
pub async fn show_form_window(app: &AppHandle, vacancy_id: &str) -> Result<bool, String> {
    let attempt = match pressed_attempt(app, vacancy_id) {
        Ok(attempt) => attempt,
        Err(reason) if reason == "form_state_unavailable" => return Err(reason),
        Err(_) => return Ok(false),
    };
    with_attempts(app, |directory| {
        ats_attempts::finish(
            directory,
            attempt,
            ats_attempts::AttemptResult::Unconfirmed,
            None,
        )
    })?;
    let Some(window) = app.get_webview_window(FORM_WINDOW_LABEL) else {
        return Ok(false);
    };
    // The candidate's own press may leave for the employer's thank-you host.
    set_pressed(app, true);
    let _ = window.center();
    let shown = window.show().is_ok() && window.set_focus().is_ok();
    // Best effort: the window is already useful without the scroll.
    if let Ok(seen) = page(app, "show_code", &Value::Null).await {
        keep_before_press(app, &seen, true);
    }
    Ok(shown)
}

#[cfg(test)]
mod steady_tests {
    use super::*;

    #[test]
    fn a_closed_vacancy_is_taken_once_the_board_keeps_saying_so() {
        let closed = json!({ "state": "vacancy_closed", "loaded": true });
        let steady = Steady::default();
        assert!(!steady.settled(&closed, Duration::ZERO));
        assert!(!steady.settled(&closed, Duration::ZERO));
        assert!(steady.settled(&closed, Duration::ZERO));
    }

    #[test]
    fn the_form_is_taken_only_once_a_loaded_page_stops_adding_fields() {
        let form = |fields: usize, loaded: bool| {
            json!({ "state": "ready", "submitButtons": 1, "step": "submit", "loaded": loaded,
                    "fields": vec![json!({}); fields] })
        };
        let steady = Steady::default();
        for value in [
            form(7, false),
            form(7, false),
            form(7, true),
            form(18, true),
        ] {
            assert!(!steady.settled(&value, Duration::ZERO));
        }
        assert!(!steady.settled(&form(18, true), Duration::ZERO));
        assert!(!steady.settled(&form(18, true), Duration::ZERO));
        assert!(steady.settled(&form(18, true), Duration::ZERO));
        let empty = Steady::default();
        assert!((0..9).all(|_| !empty.settled(&form(0, true), LOAD_WAIT)));
    }

    #[test]
    fn a_page_that_did_not_load_is_not_a_page_without_a_form() {
        let page = |state: &str, host: &str, loaded: bool| json!({ "state": state, "host": host, "loaded": loaded });
        let board = "job-boards.greenhouse.io";
        assert!(not_loaded(&page("form_missing", board, false)));
        assert!(not_loaded(&page("form_missing", "", true)));
        assert!(not_loaded(&page("form_missing", "chromewebdata", true)));
        assert!(not_loaded(&Value::Null));
        assert!(!not_loaded(&page("form_missing", board, true)));
        assert!(!not_loaded(&page("ready", board, false)));
        assert!(!not_loaded(&page("account_required", board, false)));
    }

    #[test]
    fn a_page_of_refusal_is_a_site_that_did_not_open() {
        let refusal = json!({ "state": "form_missing", "host": "jobs.dayforcehcm.com", "loaded": true, "refused": true });
        assert!(not_loaded(&refusal));
        let steady = Steady::default();
        assert!(!steady.settled(&refusal, LOAD_WAIT - Duration::from_secs(1)));
        assert!(steady.settled(&refusal, LOAD_WAIT));
    }

    #[test]
    fn a_page_that_never_finishes_loading_is_taken_by_its_steady_form() {
        let form = json!({ "state": "ready", "submitButtons": 1, "loaded": false, "fields": [{}] });
        let early = Steady::default();
        assert!((0..9).all(|_| !early.settled(&form, LOAD_WAIT - Duration::from_secs(1))));
        assert!(!early.settled(&form, LOAD_WAIT));
        assert!(!early.settled(&form, LOAD_WAIT));
        assert!(early.settled(&form, LOAD_WAIT));
    }
}

#[cfg(test)]
mod baseline_tests {
    use super::*;
    use serde_json::json;

    // The board reloads with its marks after our press; the hand-over must not take them.
    #[test]
    fn a_baseline_taken_by_a_press_outlives_the_hand_over() {
        let ours = json!({ "invalidBefore": [], "countedBefore": false });
        let later = json!({ "invalidBefore": ["name:email"], "countedBefore": true });
        let (mut invalid, mut counted) = (Value::Null, Value::Null);
        take_baseline(
            &mut invalid,
            &mut counted,
            &json!({ "state": "shown" }),
            true,
        );
        assert!(counted.is_null());
        take_baseline(&mut invalid, &mut counted, &ours, true);
        take_baseline(&mut invalid, &mut counted, &later, true);
        assert_eq!(
            (invalid.clone(), counted.clone()),
            (json!([]), json!(false))
        );
        // Our own next press is read against the page as it is by then.
        take_baseline(&mut invalid, &mut counted, &later, false);
        assert_eq!((invalid, counted), (json!(["name:email"]), json!(true)));
    }
}
