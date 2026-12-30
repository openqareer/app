//! B641: the candidate's confirmed answers in the LinkedIn Easy Apply form,
//! in the candidate's own LinkedIn window of the app. One fixed script compiled
//! into the app; the answers enter it only as a JSON literal. It opens the form,
//! fills empty fields and goes to the next step, and stops at «Submit
//! application»: the candidate presses it. Answer values never reach diagnostics.

use crate::connector_session::{
    append_connector_diagnostic, eval_json, is_allowed_session_url, is_session_window_on_screen,
    is_transient_eval_error, open_session_window, pace_linkedin_navigation,
    read_fresh_session_page, session_route_is_stale, session_window_label, show_session_window,
    SessionWindowRequest,
};
use serde::{Deserialize, Serialize};
use std::sync::atomic::{AtomicBool, Ordering};
use std::time::Duration;
use tauri::{AppHandle, Manager};

const SCRIPT: &str = include_str!("linkedin_easy_apply.js");
const ACT_MARK: &str = "__OQ_EASY_APPLY__";
const KEYS: [&str; 9] = [
    "name", "email", "phone", "city", "years", "right", "visa", "salary", "start",
];
const MAX_FIELDS: usize = 60;
const MAX_ANSWERS: usize = 80;
const MAX_TEXT_CHARS: usize = 500;
const MAX_VALUE_CHARS: usize = 4_000;
const MAX_LETTER_CHARS: usize = 10_000;
const MAX_JOB_ID_DIGITS: usize = 20;
/// The whole form, every step, including LinkedIn's own pauses.
const RUN_WAIT: Duration = Duration::from_secs(90);
const POLL: Duration = Duration::from_millis(700);
/// A job page that is only read: it draws in parts, and the script waits until it is steady.
const LOOK_WAIT: Duration = Duration::from_secs(40);
/// A person does not press «Next» the instant a step draws.
const STEP_PAUSE: Duration = Duration::from_millis(1_500);
const MAX_STEPS: usize = 12;
/// A PDF or Word resume of a few megabytes, base64-encoded.
const MAX_RESUME_BASE64: usize = 7 * 1024 * 1024;
const RESUME_TYPES: [&str; 3] = [
    "application/pdf",
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct EasyApplyField {
    pub key: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub skill: Option<String>,
    pub value: String,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct EasyApplyAnswer {
    pub text: String,
    pub value: String,
}

/// The resume the candidate approved for this vacancy, attached to the form's file field.
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
pub struct EasyApplyResume {
    pub name: String,
    #[serde(rename = "type")]
    pub kind: String,
    pub base64: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct EasyApplyRequest {
    pub job_id: String,
    pub fields: Vec<EasyApplyField>,
    pub answers: Vec<EasyApplyAnswer>,
    /// B787: the letter for this vacancy, typed into a field labelled as a cover letter.
    #[serde(default)]
    pub cover_letter: Option<String>,
    /// The candidate pressed «Отправить в LinkedIn»: the script presses «Submit application».
    #[serde(default)]
    pub submit: bool,
    #[serde(default)]
    pub resume: Option<EasyApplyResume>,
    /// Only looks whether the candidate pressed «Submit application» in the window itself.
    #[serde(default)]
    pub watch: bool,
    /// B922: an automatic application. The window stays off screen; one the candidate has
    /// open is left alone (`session_window_in_use`).
    #[serde(default)]
    pub background: bool,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct EasyApplyReport {
    /// `ready` (stopped at «Submit application»), `sent` (only on the candidate's
    /// confirmation), `needs_candidate` or `failed`.
    pub outcome: String,
    pub failure_code: Option<String>,
    /// Required fields the candidate still fills on the current step.
    pub missing: u32,
    /// The resume file the form shows as chosen, when it shows one.
    pub resume_file: Option<String>,
    /// That file is the approved one, uploaded by this run.
    pub resume_ours: bool,
    /// When LinkedIn says the application had already been submitted.
    pub applied_at: Option<String>,
}

impl EasyApplyReport {
    fn failed(code: &str) -> Self {
        Self {
            outcome: "failed".into(),
            failure_code: Some(code.into()),
            missing: 0,
            resume_file: None,
            resume_ours: false,
            applied_at: None,
        }
    }
}

fn bounded(text: &str, limit: usize) -> bool {
    !text.trim().is_empty() && text.chars().count() <= limit
}

fn resume_ok(resume: &EasyApplyResume) -> bool {
    bounded(&resume.name, MAX_TEXT_CHARS)
        && [".pdf", ".doc", ".docx"]
            .iter()
            .any(|end| resume.name.to_ascii_lowercase().ends_with(end))
        && RESUME_TYPES.contains(&resume.kind.as_str())
        && !resume.base64.is_empty()
        && resume.base64.len() <= MAX_RESUME_BASE64
        && resume
            .base64
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'+' | b'/' | b'='))
}

pub fn validate_request(request: &EasyApplyRequest) -> Result<(), String> {
    let id = &request.job_id;
    if id.is_empty() || id.len() > MAX_JOB_ID_DIGITS || !id.bytes().all(|b| b.is_ascii_digit()) {
        return Err("invalid_job".into());
    }
    let fields_ok = request.fields.len() <= MAX_FIELDS
        && request.fields.iter().all(|field| {
            KEYS.contains(&field.key.as_str())
                && bounded(&field.value, MAX_VALUE_CHARS)
                && (field.key == "years") == field.skill.is_some()
                && field
                    .skill
                    .as_deref()
                    .is_none_or(|skill| bounded(skill, MAX_TEXT_CHARS))
        });
    let answers_ok = request.answers.len() <= MAX_ANSWERS
        && request.answers.iter().all(|answer| {
            bounded(&answer.text, MAX_TEXT_CHARS) && bounded(&answer.value, MAX_VALUE_CHARS)
        });
    if !request.resume.as_ref().is_none_or(resume_ok) {
        return Err("invalid_resume".into());
    }
    if request.watch && request.submit {
        return Err("invalid_watch".into());
    }
    let letter_ok = request
        .cover_letter
        .as_deref()
        .is_none_or(|letter| bounded(letter, MAX_LETTER_CHARS));
    if fields_ok && answers_ok && letter_ok {
        Ok(())
    } else {
        Err("invalid_answers".into())
    }
}

pub fn job_url(job_id: &str) -> String {
    format!("https://www.linkedin.com/jobs/view/{job_id}/")
}

pub fn step_script(request: &EasyApplyRequest) -> String {
    script_of(serde_json::json!({
        "fields": request.fields,
        "answers": request.answers,
        "coverLetter": request.cover_letter,
        "submit": request.submit,
        "resume": request.resume,
        "watch": request.watch,
        "background": request.background,
    }))
}

/// The script that only looks: no answers and no resume enter the page.
pub fn look_script() -> String {
    script_of(serde_json::json!({ "watch": true, "look": true }))
}

fn script_of(act: serde_json::Value) -> String {
    SCRIPT.replacen(ACT_MARK, &act.to_string(), 1)
}

/// The window is shared: answers go only into the vacancy they were prepared for.
fn is_job_page(url: &str, job_id: &str) -> bool {
    if !is_allowed_session_url("linkedin", url) {
        return false;
    }
    let Ok(url) = tauri::Url::parse(url) else {
        return false;
    };
    if url
        .query_pairs()
        .any(|(key, value)| key == "currentJobId" && value == job_id)
    {
        return true;
    }
    url.path()
        .strip_prefix("/jobs/view/")
        .map(|rest| rest.trim_end_matches('/'))
        .and_then(|slug| slug.rsplit('-').next())
        .is_some_and(|id| id == job_id)
}

/// LinkedIn sent the window to a sign-in or a check instead of the vacancy.
fn left_job_code(url: &str) -> &'static str {
    let path = tauri::Url::parse(url)
        .ok()
        .filter(|_| is_allowed_session_url("linkedin", url))
        .map(|url| url.path().to_string())
        .unwrap_or_default();
    match path.trim_start_matches('/').split('/').next() {
        Some("checkpoint") => "captcha",
        Some("login" | "uas" | "authwall" | "signup") => "signed_out",
        _ => "target_redirect_rejected",
    }
}

/// Nothing of the vacancy was opened: a slow or unreadable page is not such a refusal,
/// the form steps wait for it themselves.
fn page_refused(error: &str) -> Option<&str> {
    let code = error.split(':').next().unwrap_or(error);
    (code.ends_with("_budget_exhausted")
        || matches!(
            code,
            "navigate_failed"
                | "session_window_missing"
                | "session_window_in_use"
                | "linkedin_read_guard_unavailable"
        ))
    .then_some(code)
}

/// Why the loaded page is of no use. A look has no form steps to wait for the page and would
/// read the previous or a half-drawn one: for it every load failure counts.
fn not_loaded(error: &str, looks_only: bool) -> Option<&str> {
    page_refused(error).or(looks_only.then_some("page_not_loaded"))
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
struct StepAnswer {
    code: String,
    #[serde(default)]
    missing: u32,
    #[serde(default)]
    resume_file: Option<String>,
    #[serde(default)]
    resume_ours: bool,
    #[serde(default)]
    applied_at: Option<String>,
}

/// LinkedIn already holds this application: the cabinet records it, with LinkedIn's date.
fn applied_before(at: Option<String>) -> EasyApplyReport {
    EasyApplyReport {
        applied_at: at.filter(|at| at.len() <= 40),
        ..sent()
    }
}

/// The file the form was last seen with: later steps and notices may not show it.
#[derive(Debug, Default)]
struct SeenResume {
    file: Option<String>,
    ours: bool,
}

impl SeenResume {
    fn note(&mut self, raw: &str) {
        let Ok(answer) = serde_json::from_str::<StepAnswer>(raw) else {
            return;
        };
        if let Some(file) = answer.resume_file {
            self.file = Some(file.chars().take(MAX_TEXT_CHARS).collect());
            self.ours = answer.resume_ours;
        }
    }

    fn into_report(self, report: EasyApplyReport) -> EasyApplyReport {
        EasyApplyReport {
            resume_file: self.file,
            resume_ours: self.ours,
            ..report
        }
    }
}

/// Where a step of the script leaves the run.
#[derive(Debug, PartialEq, Eq)]
enum Step {
    Again,
    Advanced,
    Done(EasyApplyReport),
}

fn sent() -> EasyApplyReport {
    EasyApplyReport {
        outcome: "sent".into(),
        failure_code: None,
        missing: 0,
        resume_file: None,
        resume_ours: false,
        applied_at: None,
    }
}

fn step_of(raw: &str, submit: bool) -> Step {
    let Ok(answer) = serde_json::from_str::<StepAnswer>(raw) else {
        return Step::Done(EasyApplyReport::failed("step_shape"));
    };
    match answer.code.as_str() {
        // `off_page`: the new window has not received the vacancy yet.
        "waiting" | "off_page" => Step::Again,
        "opening" | "next" => Step::Advanced,
        "submitting" if submit => Step::Advanced,
        "already_sent" if submit => Step::Done(sent()),
        "applied_before" => Step::Done(applied_before(answer.applied_at)),
        "ready" => Step::Done(EasyApplyReport {
            outcome: "ready".into(),
            failure_code: None,
            missing: 0,
            resume_file: None,
            resume_ours: false,
            applied_at: None,
        }),
        "needs_candidate" => Step::Done(EasyApplyReport {
            outcome: "needs_candidate".into(),
            failure_code: None,
            missing: answer.missing,
            resume_file: None,
            resume_ours: false,
            applied_at: None,
        }),
        code => Step::Done(EasyApplyReport::failed(code)),
    }
}

fn is_press(raw: &str) -> bool {
    serde_json::from_str::<StepAnswer>(raw).is_ok_and(|answer| answer.code == "submitting")
}

static RUNNING: AtomicBool = AtomicBool::new(false);

struct Guard;

impl Guard {
    fn take() -> Option<Self> {
        RUNNING
            .compare_exchange(false, true, Ordering::SeqCst, Ordering::SeqCst)
            .ok()
            .map(|_| Guard)
    }
}

impl Drop for Guard {
    fn drop(&mut self) {
        RUNNING.store(false, Ordering::SeqCst);
    }
}

/// The candidate opened the LinkedIn window while an automatic application was running: it is theirs.
fn candidate_took_window(app: &AppHandle, request: &EasyApplyRequest) -> bool {
    request.background && is_session_window_on_screen(app, "linkedin")
}

/// A lost answer of the sending run may be the answer of the press itself.
fn may_have_pressed(answer: &Result<String, String>, submit: bool) -> bool {
    match answer {
        Ok(raw) => is_press(raw),
        Err(error) => submit && is_transient_eval_error(error),
    }
}

/// Nobody watches an automatic application. Once its «Submit application» was pressed, only an
/// explicit confirmation says how it ended: a form drawn anew is not proof that nothing was sent.
fn after_press(report: EasyApplyReport, pressed: bool) -> EasyApplyReport {
    if pressed && report.outcome != "sent" {
        return EasyApplyReport::failed("no_confirmation");
    }
    report
}

async fn drive(
    app: &AppHandle,
    window: &tauri::Webview,
    request: &EasyApplyRequest,
    script: &str,
) -> EasyApplyReport {
    let mut pressed = false;
    let report = fill_and_send(app, window, request, script, &mut pressed).await;
    after_press(report, pressed && request.background)
}

/// `pressed` becomes true once «Submit application» was pressed or could have been.
async fn fill_and_send(
    app: &AppHandle,
    window: &tauri::Webview,
    request: &EasyApplyRequest,
    script: &str,
    pressed: &mut bool,
) -> EasyApplyReport {
    let deadline = tokio::time::Instant::now() + RUN_WAIT;
    let mut steps = 0;
    let mut resume = SeenResume::default();
    loop {
        if candidate_took_window(app, request) {
            return EasyApplyReport::failed("session_window_in_use");
        }
        let at = window.url().map(|url| url.to_string()).unwrap_or_default();
        if !is_job_page(&at, &request.job_id) {
            return EasyApplyReport::failed(left_job_code(&at));
        }
        let answer = eval_json(window, script).await;
        *pressed |= may_have_pressed(&answer, request.submit);
        let step = match answer {
            Ok(raw) => {
                resume.note(&raw);
                step_of(&raw, request.submit)
            }
            Err(error) if is_transient_eval_error(&error) => Step::Again,
            Err(_) => Step::Done(EasyApplyReport::failed("script_error")),
        };
        match step {
            Step::Done(report) => return resume.into_report(report),
            Step::Advanced => {
                steps += 1;
                if steps > MAX_STEPS {
                    return EasyApplyReport::failed("too_many_steps");
                }
                tokio::time::sleep(STEP_PAUSE).await;
            }
            Step::Again => tokio::time::sleep(POLL).await,
        }
        if tokio::time::Instant::now() >= deadline {
            return EasyApplyReport::failed(if steps == 0 {
                "no_easy_apply"
            } else {
                "form_timeout"
            });
        }
    }
}

/// `ready` — the window still waits for the candidate; `failed` — there is nothing to watch.
fn watched(raw: &str) -> EasyApplyReport {
    match serde_json::from_str::<StepAnswer>(raw) {
        Ok(answer) if answer.code == "already_sent" => sent(),
        Ok(answer) if answer.code == "applied_before" => applied_before(answer.applied_at),
        Ok(answer) if matches!(answer.code.as_str(), "waiting" | "off_page") => EasyApplyReport {
            outcome: "ready".into(),
            ..sent()
        },
        _ => EasyApplyReport::failed("watch_ended"),
    }
}

/// One look at the open window: nothing is opened, reloaded, filled or pressed.
async fn watch_once(app: &AppHandle, request: &EasyApplyRequest) -> EasyApplyReport {
    let window = session_window_label("linkedin").and_then(|label| app.get_webview(label));
    let Some(window) = window.filter(|window| {
        window
            .url()
            .is_ok_and(|url| is_job_page(url.as_str(), &request.job_id))
    }) else {
        return EasyApplyReport::failed("watch_ended");
    };
    let report = match eval_json(&window, &step_script(request)).await {
        Ok(raw) => watched(&raw),
        Err(error) if is_transient_eval_error(&error) => watched(r#"{"code":"waiting"}"#),
        Err(_) => EasyApplyReport::failed("watch_ended"),
    };
    if report.outcome == "sent" {
        let _ = append_connector_diagnostic(
            app,
            "linkedin-easy-apply",
            "result",
            Some("sent_in_window"),
        );
    }
    report
}

/// The candidate checked the form in this very page and may have corrected it: the
/// confirmed send presses its button there. A reload would bring back the old answers.
fn keeps_page(request: &EasyApplyRequest, shown: Option<&str>) -> bool {
    request.submit && shown.is_some_and(|url| is_job_page(url, &request.job_id))
}

fn refused(app: &AppHandle, code: &str) -> EasyApplyReport {
    let _ = append_connector_diagnostic(app, "linkedin-easy-apply", "result", Some(code));
    EasyApplyReport::failed(code)
}

/// Opens the vacancy in the candidate's LinkedIn window and fills the form: on screen after the
/// candidate's press, off screen for an automatic application.
pub async fn run_easy_apply(
    app: &AppHandle,
    request: EasyApplyRequest,
) -> Result<EasyApplyReport, String> {
    validate_request(&request)?;
    if request.watch {
        return Ok(watch_once(app, &request).await);
    }
    let Some(_running) = Guard::take() else {
        return Ok(EasyApplyReport::failed("apply_running"));
    };
    let window = match open_job_page(app, &request, false).await? {
        Ok(window) => window,
        Err(code) => return Ok(refused(app, &code)),
    };
    let script = step_script(&request);
    let report = drive(app, &window, &request, &script).await;
    let detail = report.failure_code.as_deref().unwrap_or(&report.outcome);
    let _ = append_connector_diagnostic(app, "linkedin-easy-apply", "result", Some(detail));
    Ok(report)
}

/// The vacancy in the candidate's LinkedIn window; `Err` inside — why it was not opened.
async fn open_job_page(
    app: &AppHandle,
    request: &EasyApplyRequest,
    looks_only: bool,
) -> Result<Result<tauri::Webview, String>, String> {
    let label = session_window_label("linkedin").ok_or("unsupported_platform")?;
    let page = SessionWindowRequest {
        platform: "linkedin".into(),
        url: job_url(&request.job_id),
        layout: None,
        session_key: None,
        background: request.background,
    };
    if candidate_took_window(app, request) {
        return Ok(Err("session_window_in_use".into()));
    }
    let shown = app
        .get_webview(label)
        .and_then(|window| window.url().ok())
        .map(String::from);
    let mut keep = keeps_page(request, shown.as_deref());
    // B841: after a restart there is no LinkedIn window. It opens here, under the guard,
    // so a second press cannot move it while answers are being filled.
    let proxy = crate::session_proxy(app, &page.url).await;
    if app.get_webview(label).is_none() || session_route_is_stale(app, label, proxy.as_ref()) {
        keep = false;
        tokio::time::sleep(pace_linkedin_navigation(app)).await;
        if candidate_took_window(app, request) {
            return Ok(Err("session_window_in_use".into()));
        }
        if !open_session_window(app, &page, proxy).await.opened {
            return Ok(Err("session_window_not_opened".into()));
        }
    } else if !request.background {
        show_session_window(app, "linkedin");
    }
    if !keep {
        if let Err(error) = read_fresh_session_page(app, &page).await {
            if let Some(code) = not_loaded(&error, looks_only) {
                return Ok(Err(code.into()));
            }
        }
    }
    let window = app.get_webview(label).ok_or("session_window_missing")?;
    Ok(Ok(window))
}

/// What a look at the job page says; `None` — it has not settled yet.
fn looked(raw: &str) -> Option<String> {
    let Ok(answer) = serde_json::from_str::<StepAnswer>(raw) else {
        return Some("step_shape".into());
    };
    (!matches!(answer.code.as_str(), "waiting" | "off_page")).then_some(answer.code)
}

async fn look_until_settled(
    app: &AppHandle,
    window: &tauri::Webview,
    request: &EasyApplyRequest,
) -> String {
    let script = look_script();
    let deadline = tokio::time::Instant::now() + LOOK_WAIT;
    while tokio::time::Instant::now() < deadline {
        if candidate_took_window(app, request) {
            return "session_window_in_use".into();
        }
        let at = window.url().map(|url| url.to_string()).unwrap_or_default();
        if !is_job_page(&at, &request.job_id) {
            return left_job_code(&at).into();
        }
        match eval_json(window, &script).await {
            Ok(raw) => {
                if let Some(code) = looked(&raw) {
                    return code;
                }
            }
            Err(error) if is_transient_eval_error(&error) => {}
            Err(_) => return "script_error".into(),
        }
        tokio::time::sleep(POLL).await;
    }
    "look_timeout".into()
}

/// B922: opens the job off screen and only looks whether LinkedIn holds the application:
/// `applied_before`, `not_applied` or why the page does not say. Fills and presses nothing.
pub async fn look_for_application(app: &AppHandle, job_id: String) -> Result<String, String> {
    let request = EasyApplyRequest {
        job_id,
        fields: Vec::new(),
        answers: Vec::new(),
        cover_letter: None,
        submit: false,
        resume: None,
        watch: true,
        background: true,
    };
    validate_request(&request)?;
    let Some(_running) = Guard::take() else {
        return Ok("apply_running".into());
    };
    let seen = match open_job_page(app, &request, true).await? {
        Ok(window) => look_until_settled(app, &window, &request).await,
        Err(code) => code,
    };
    let _ = append_connector_diagnostic(app, "linkedin-easy-apply", "look", Some(&seen));
    Ok(seen)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn request(job: &str) -> EasyApplyRequest {
        EasyApplyRequest {
            job_id: job.into(),
            fields: vec![
                EasyApplyField {
                    key: "phone".into(),
                    skill: None,
                    value: "+7 965".into(),
                },
                EasyApplyField {
                    key: "years".into(),
                    skill: Some("Linux".into()),
                    value: "2".into(),
                },
            ],
            answers: vec![EasyApplyAnswer {
                text: "Why?".into(),
                value: "Because".into(),
            }],
            cover_letter: None,
            submit: false,
            resume: None,
            watch: false,
            background: false,
        }
    }

    #[test]
    fn an_automatic_application_asks_for_the_background_and_a_press_does_not() {
        let from = |extra: &str| {
            let raw = format!(r#"{{"jobId":"1","fields":[],"answers":[]{extra}}}"#);
            serde_json::from_str::<EasyApplyRequest>(&raw).expect("request")
        };
        assert!(!from("").background);
        assert!(from(r#","background":true"#).background);
    }

    #[test]
    fn the_letter_enters_the_page_only_within_its_limit() {
        let with = |letter: String| EasyApplyRequest {
            cover_letter: Some(letter),
            ..request("1")
        };
        assert!(step_script(&with("Dear team".into())).contains("\"coverLetter\":\"Dear team\""));
        assert!(validate_request(&with("a".repeat(MAX_LETTER_CHARS))).is_ok());
        assert!(validate_request(&with("a".repeat(MAX_LETTER_CHARS + 1))).is_err());
        assert!(validate_request(&with(" ".into())).is_err());
    }

    #[test]
    fn a_lost_answer_of_the_sending_run_counts_as_a_possible_press() {
        let answer = |raw: &str| Ok(raw.to_string());
        let lost = |error: &str| Err(error.to_string());
        assert!(may_have_pressed(&lost("eval_timeout"), true));
        assert!(may_have_pressed(&lost("eval_cancelled"), true));
        assert!(may_have_pressed(&answer(r#"{"code":"submitting"}"#), true));
        // Filling never presses «Submit application», whatever the page answers.
        assert!(!may_have_pressed(&lost("eval_timeout"), false));
        assert!(!may_have_pressed(&lost("session_window_missing"), true));
        assert!(!may_have_pressed(&answer(r#"{"code":"ready"}"#), true));
    }

    #[test]
    fn after_the_press_only_a_confirmation_tells_how_an_automatic_application_ended() {
        assert!(is_press(r#"{"code":"submitting"}"#));
        assert!(!is_press(r#"{"code":"ready"}"#));
        assert!(!is_press("not json"));
        let ready = || EasyApplyReport {
            outcome: "ready".into(),
            failure_code: None,
            ..EasyApplyReport::failed("x")
        };
        let unknown = EasyApplyReport::failed("no_confirmation");
        assert_eq!(after_press(ready(), true), unknown);
        assert_eq!(
            after_press(EasyApplyReport::failed("session_window_in_use"), true),
            unknown
        );
        assert_eq!(after_press(sent(), true), sent());
        assert_eq!(after_press(ready(), false), ready());
    }

    #[test]
    fn a_window_the_candidate_opened_stops_the_run() {
        assert_eq!(
            page_refused("session_window_in_use"),
            Some("session_window_in_use")
        );
    }

    #[test]
    fn an_application_linkedin_already_holds_is_reported_with_its_date() {
        let raw = r#"{"code":"applied_before","appliedAt":"2026-12-16T19:58:00.000Z"}"#;
        let Step::Done(report) = step_of(raw, false) else {
            panic!("applied_before ends the run");
        };
        assert_eq!(report.outcome, "sent");
        assert_eq!(
            report.applied_at.as_deref(),
            Some("2026-12-16T19:58:00.000Z")
        );
        assert_eq!(watched(raw), report);
    }

    #[test]
    fn a_look_carries_nothing_to_send_and_waits_for_a_settled_page() {
        let script = look_script();
        assert!(script.contains(r#"var ACT = {"look":true,"watch":true};"#));
        assert!(!script.contains(ACT_MARK));
        assert_eq!(looked(r#"{"code":"waiting"}"#), None);
        assert_eq!(looked(r#"{"code":"off_page"}"#), None);
        for code in ["applied_before", "not_applied", "signed_out", "job_closed"] {
            let raw = format!(r#"{{"code":"{code}"}}"#);
            assert_eq!(looked(&raw).as_deref(), Some(code));
        }
        assert_eq!(looked("null").as_deref(), Some("step_shape"));
    }

    #[test]
    fn watching_only_reports_what_the_window_shows() {
        assert_eq!(watched(r#"{"code":"already_sent"}"#).outcome, "sent");
        assert_eq!(watched(r#"{"code":"waiting"}"#).outcome, "ready");
        assert_eq!(watched(r#"{"code":"signed_out"}"#).outcome, "failed");
        let both = EasyApplyRequest {
            watch: true,
            submit: true,
            ..request("1")
        };
        assert_eq!(validate_request(&both), Err("invalid_watch".into()));
    }

    #[test]
    fn takes_only_a_bounded_document_as_the_resume() {
        let with = |name: &str, kind: &str, base64: &str| EasyApplyRequest {
            resume: Some(EasyApplyResume {
                name: name.into(),
                kind: kind.into(),
                base64: base64.into(),
            }),
            ..request("1")
        };
        assert!(validate_request(&with("A.pdf", "application/pdf", "JVBERg==")).is_ok());
        for bad in [
            with("A.exe", "application/pdf", "JVBERg=="),
            with("A.pdf", "text/html", "JVBERg=="),
            with("A.pdf", "application/pdf", ""),
            with("A.pdf", "application/pdf", "\"};x"),
        ] {
            assert_eq!(validate_request(&bad), Err("invalid_resume".into()));
        }
    }

    #[test]
    fn the_report_names_the_resume_the_form_was_last_seen_with() {
        let mut seen = SeenResume::default();
        seen.note(r#"{"code":"next","resumeFile":"A.pdf","resumeOurs":true}"#);
        seen.note(r#"{"code":"ready","resumeOurs":false}"#);
        let report = seen.into_report(sent());
        assert_eq!(report.resume_file.as_deref(), Some("A.pdf"));
        assert!(report.resume_ours);
    }

    #[test]
    fn only_the_requested_vacancy_may_be_filled() {
        for url in [
            "https://www.linkedin.com/jobs/view/4487604103/",
            "https://www.linkedin.com/jobs/view/4487604103?refId=a",
            "https://www.linkedin.com/jobs/view/director-of-operations-4487604103/",
            "https://www.linkedin.com/jobs/search/?currentJobId=4487604103",
        ] {
            assert!(is_job_page(url, "4487604103"), "{url}");
        }
        for url in [
            "https://www.linkedin.com/jobs/view/4487891415/",
            "https://www.linkedin.com/jobs/view/14487604103/",
            "https://www.linkedin.com/jobs/search/?currentJobId=44876041030",
            "https://www.linkedin.com/feed/",
            "https://example.com/jobs/view/4487604103/",
            "about:blank",
        ] {
            assert!(!is_job_page(url, "4487604103"), "{url}");
        }
    }

    #[test]
    fn a_confirmed_send_keeps_the_form_the_candidate_checked() {
        let send = EasyApplyRequest {
            submit: true,
            ..request("4487891415")
        };
        let job = job_url("4487891415");
        assert!(keeps_page(&send, Some(&job)));
        // Filling starts from a fresh page; another vacancy or no window too.
        assert!(!keeps_page(&request("4487891415"), Some(&job)));
        assert!(!keeps_page(&send, Some(&job_url("1"))));
        assert!(!keeps_page(&send, None));
    }

    #[test]
    fn names_the_sign_in_or_check_linkedin_opened_instead_of_the_vacancy() {
        for (url, code) in [
            (
                "https://www.linkedin.com/login?session_redirect=x",
                "signed_out",
            ),
            ("https://www.linkedin.com/uas/login", "signed_out"),
            ("https://www.linkedin.com/authwall?trk=x", "signed_out"),
            ("https://www.linkedin.com/checkpoint/challenge/1", "captcha"),
            ("https://www.linkedin.com/feed/", "target_redirect_rejected"),
            ("https://example.com/login", "target_redirect_rejected"),
            ("", "target_redirect_rejected"),
        ] {
            assert_eq!(left_job_code(url), code, "{url}");
        }
    }

    #[test]
    fn only_a_page_that_was_never_opened_ends_the_run() {
        for (error, code) in [
            (
                "linkedin_read_budget_exhausted",
                "linkedin_read_budget_exhausted",
            ),
            ("navigate_failed: x", "navigate_failed"),
        ] {
            assert_eq!(page_refused(error), Some(code));
        }
        assert_eq!(page_refused("page_load_timeout"), None);
        assert_eq!(page_refused("body_shape: x"), None);
    }

    #[test]
    fn a_look_never_reads_a_page_that_failed_to_load() {
        for error in ["page_load_timeout", "body_shape: x", "anything else"] {
            assert_eq!(not_loaded(error, true), Some("page_not_loaded"), "{error}");
            assert_eq!(not_loaded(error, false), None, "{error}");
        }
        for looks_only in [true, false] {
            assert_eq!(
                not_loaded("session_window_in_use", looks_only),
                Some("session_window_in_use")
            );
        }
    }

    #[test]
    fn a_page_that_has_not_arrived_is_waited_for() {
        assert_eq!(step_of(r#"{"code":"off_page"}"#, false), Step::Again);
    }

    #[test]
    fn accepts_only_a_numeric_job_and_bounded_known_answers() {
        assert!(validate_request(&request("4487891415")).is_ok());
        for job in ["", "12a", "../1", &"1".repeat(21)] {
            assert!(validate_request(&request(job)).is_err(), "{job}");
        }
        let mut odd = request("1");
        odd.fields[0].key = "password".into();
        assert!(validate_request(&odd).is_err());
        let mut skill_less = request("1");
        skill_less.fields[1].skill = None;
        assert!(validate_request(&skill_less).is_err());
        let mut long = request("1");
        long.answers[0].value = "я".repeat(MAX_VALUE_CHARS + 1);
        assert!(validate_request(&long).is_err());
    }

    #[test]
    fn the_answers_enter_the_script_as_one_json_literal() {
        assert_eq!(SCRIPT.matches(ACT_MARK).count(), 1);
        let mut tricky = request("1");
        tricky.answers[0].value = "\"};alert(1)//__OQ_EASY_APPLY__".into();
        let script = step_script(&tricky);
        assert!(script.contains(r#"\"};alert(1)//__OQ_EASY_APPLY__"#));
        for call in [
            "fetch(",
            "XMLHttpRequest",
            "requestSubmit",
            ".submit(",
            "location.assign",
        ] {
            assert!(!SCRIPT.contains(call), "{call}");
        }
    }

    #[test]
    fn stops_at_submit_and_never_reports_sent() {
        assert_eq!(step_of(r#"{"code":"waiting"}"#, false), Step::Again);
        assert_eq!(step_of(r#"{"code":"next"}"#, false), Step::Advanced);
        let Step::Done(ready) = step_of(r#"{"code":"ready"}"#, false) else {
            panic!("ready ends the run");
        };
        assert_eq!(ready.outcome, "ready");
        let Step::Done(left) = step_of(r#"{"code":"needs_candidate","missing":2}"#, false) else {
            panic!("needs_candidate ends the run");
        };
        assert_eq!(
            (left.outcome.as_str(), left.missing),
            ("needs_candidate", 2)
        );
        let Step::Done(odd) = step_of("null", false) else {
            panic!("bad shape ends the run");
        };
        assert_eq!(odd.failure_code.as_deref(), Some("step_shape"));
    }

    #[test]
    fn reports_sent_only_when_the_candidate_confirmed() {
        assert_eq!(step_of(r#"{"code":"submitting"}"#, true), Step::Advanced);
        assert_eq!(
            step_of(r#"{"code":"already_sent"}"#, true),
            Step::Done(sent())
        );
        let Step::Done(unasked) = step_of(r#"{"code":"submitting"}"#, false) else {
            panic!("an unasked submit ends the run");
        };
        assert_eq!(unasked.outcome, "failed");
        assert!(step_script(&EasyApplyRequest {
            submit: true,
            ..request("1")
        })
        .contains(r#""submit":true"#));
    }

    #[test]
    fn opens_the_job_on_linkedin_only() {
        assert!(is_allowed_session_url("linkedin", &job_url("4487891415")));
    }
}
