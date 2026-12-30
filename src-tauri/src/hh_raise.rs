//! B699: raising the candidate's resume on hh.ru («Поднять в поиске»), in the
//! candidate's own hh.ru session window and only for a task the server handed
//! out. The web view passes the resume id; it is validated here and put into
//! the address, so page script can never be supplied from outside. The page
//! script (`hh_raise_page.js`) reads no views or invitations: it classifies the
//! page and presses one button. Anything unexpected is reported, never retried.

use crate::connector_session::{
    append_connector_diagnostic, eval_json, is_allowed_session_url, is_session_window_on_screen,
    is_transient_eval_error, read_fresh_session_page, session_window_label, SessionWindowRequest,
    HH_SIGNED_IN_SELECTOR,
};
use crate::hh_apply::{is_early_signed_out, RunningGuard};
use serde::{Deserialize, Serialize};
use std::time::Duration;
use tauri::{AppHandle, Manager};

const RESUME_ID_MAX: usize = 64;
const STEP_POLL: Duration = Duration::from_millis(500);
/// The resume page draws, the button is pressed and hh.ru answers within this time.
const RESUME_WAIT: Duration = Duration::from_secs(12);
/// The same on the resume list, navigation included.
const LIST_WAIT: Duration = Duration::from_secs(20);
const LIST_URL: &str = "https://hh.ru/applicant/resumes";
/// The unfolded list: the short one shows only the first cards.
const FULL_LIST_URL: &str = "https://hh.ru/applicant/my_resumes";
const PAGE_SCRIPT: &str = include_str!("hh_raise_page.js");
const SIGNED_IN_PLACEHOLDER: &str = "__SIGNED_IN_SELECTOR__";
const RESUME_ID_PLACEHOLDER: &str = "__RESUME_ID__";
const LIST_MODE_PLACEHOLDER: &str = "__LIST_MODE__";
const MAY_PRESS_PLACEHOLDER: &str = "__MAY_PRESS__";

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct HhRaiseRequest {
    pub resume_id: String,
}

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct HhRaiseReport {
    /// `ok`, `captcha`, `logged_out`, `foreign_page`, `too_early`, `no_resume`,
    /// `no_button`, `error`,
    /// or `busy` (the window is taken by a response or a person; nothing was done).
    pub outcome: String,
    /// With `too_early`: the HH:MM (Moscow) printed on the button.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub available_at: Option<String>,
}

impl HhRaiseReport {
    fn of(outcome: &str) -> Self {
        Self {
            outcome: outcome.to_string(),
            available_at: None,
        }
    }
}

#[derive(Deserialize)]
struct StepResult {
    code: String,
    /// The raise button has been pressed in this run.
    #[serde(default)]
    pressed: bool,
    /// Set only by a signed-in page: whether it shows this resume (B868).
    #[serde(default)]
    card: Option<bool>,
    /// The time on the button, only with `too_early`.
    #[serde(default)]
    available: Option<String>,
}

#[derive(Clone, Copy, PartialEq, Eq)]
enum Page {
    Resume,
    List,
}

struct Answer {
    code: String,
    pressed: bool,
    available: Option<String>,
}

/// hh.ru resume ids are hex hashes (or plain numbers): nothing else gets near a script or an address.
pub fn validate_request(request: &HhRaiseRequest) -> Result<(), String> {
    let id = &request.resume_id;
    if id.is_empty() || id.len() > RESUME_ID_MAX || !id.chars().all(|c| c.is_ascii_hexdigit()) {
        return Err("resume_id_invalid".into());
    }
    Ok(())
}

pub fn resume_url(resume_id: &str) -> String {
    format!("https://hh.ru/resume/{resume_id}")
}

/// The page script with the run's values embedded as JSON literals.
fn page_script(resume_id: &str, page: Page, may_press: bool) -> String {
    let literal = |value: &str| serde_json::to_string(value).unwrap_or_else(|_| "\"\"".to_string());
    PAGE_SCRIPT
        .replace(SIGNED_IN_PLACEHOLDER, &literal(HH_SIGNED_IN_SELECTOR))
        .replace(RESUME_ID_PLACEHOLDER, &literal(resume_id))
        .replace(LIST_MODE_PLACEHOLDER, &(page == Page::List).to_string())
        .replace(MAY_PRESS_PLACEHOLDER, &may_press.to_string())
}

/// Why the time ran out, for the local diagnostics log.
fn timeout_reason(page: Page, pressed: bool, card: Option<bool>) -> &'static str {
    match (page, pressed, card) {
        (_, true, _) => "timeout_unconfirmed",
        (Page::List, false, Some(false)) => "list_no_card",
        (_, false, Some(true)) => "timeout_no_button",
        // The page never showed itself to a signed-in person: nothing to name.
        _ => "timeout_unseen",
    }
}

fn is_timeout(code: &str) -> bool {
    matches!(
        code,
        "timeout_unconfirmed" | "list_no_card" | "timeout_no_button" | "timeout_unseen"
    )
}

/// The resume page settled nothing: the list is where to look next.
fn goes_to_list(code: &str) -> bool {
    code == "redirected" || is_timeout(code)
}

/// Maps the last page answer to one of the outcomes the server accepts.
pub fn report_for(code: &str) -> HhRaiseReport {
    match code {
        "ok" | "captcha" | "logged_out" | "foreign_page" | "too_early" => HhRaiseReport::of(code),
        // The reason the candidate can act on: no card of this resume, or no button on it.
        "list_no_card" => HhRaiseReport::of("no_resume"),
        "timeout_no_button" => HhRaiseReport::of("no_button"),
        _ => HhRaiseReport::of("error"),
    }
}

/// The section of an hh.ru address for the diagnostics log: words only, no ids.
fn section_code(path: &str) -> String {
    let words: Vec<&str> = path
        .split('/')
        .filter(|part| !part.is_empty())
        .take(3)
        .take_while(|part| part.chars().all(|c| c.is_ascii_lowercase() || c == '_'))
        .collect();
    let mut code = format!("from_{}", words.join("_"));
    code.truncate(60);
    code
}

/// Strictly HH:MM: nothing else from the page reaches the server.
fn is_clock(value: &str) -> bool {
    let bytes = value.as_bytes();
    bytes.len() == 5
        && bytes[2] == b':'
        && [0, 1, 3, 4].iter().all(|&i| bytes[i].is_ascii_digit())
        && &value[..2] < "24"
        && &value[3..] < "60"
}

async fn step(window: &tauri::Webview, script: &str) -> Result<StepResult, String> {
    let raw = eval_json(window, script).await?;
    serde_json::from_str::<StepResult>(&raw).map_err(|_| "step_shape".to_string())
}

/// Polls the page script until it answers something other than `waiting`.
async fn wait_for_answer(
    window: &tauri::Webview,
    resume_id: &str,
    page: Page,
    may_press: bool,
) -> Answer {
    let script = page_script(resume_id, page, may_press);
    let started = tokio::time::Instant::now();
    let limit = match page {
        Page::Resume => RESUME_WAIT,
        Page::List => LIST_WAIT,
    };
    let mut pressed = !may_press;
    let mut card = None;
    let answer = |code: &str, pressed| Answer {
        code: code.to_string(),
        pressed,
        available: None,
    };
    loop {
        match step(window, &script).await {
            Ok(result) if is_early_signed_out(&result.code, started.elapsed()) => {}
            Ok(result) if result.code != "waiting" => {
                return Answer {
                    available: result.available,
                    ..answer(&result.code, pressed || result.pressed)
                }
            }
            Ok(result) => {
                pressed |= result.pressed;
                card = result.card.or(card);
            }
            Err(error) if !is_transient_eval_error(&error) => {
                return answer("script_error", pressed)
            }
            Err(_) => {}
        }
        if started.elapsed() >= limit {
            return answer(timeout_reason(page, pressed, card), pressed);
        }
        tokio::time::sleep(STEP_POLL).await;
    }
}

/// Opens a list address and waits for its answer; `None` when it cannot be opened.
async fn on_list(
    window: &tauri::Webview,
    resume_id: &str,
    url: &str,
    may_press: bool,
) -> Option<Answer> {
    // Best effort: a page that cannot be marked is one that is already unloading.
    let _ = eval_json(window, "(window.__oqStale = true, JSON.stringify(null))").await;
    window.navigate(url.parse().ok()?).ok()?;
    tokio::time::sleep(STEP_POLL).await;
    Some(wait_for_answer(window, resume_id, Page::List, may_press).await)
}

/// The resume page first; when it settles nothing, the resume list, and the full
/// list when the short one has no card of this resume.
async fn raise(app: &AppHandle, window: &tauri::Webview, resume_id: &str) -> Answer {
    let first = wait_for_answer(window, resume_id, Page::Resume, true).await;
    if !goes_to_list(&first.code) {
        return first;
    }
    if first.code == "redirected" {
        if let Ok(url) = window.url() {
            let section = section_code(url.path());
            let _ = append_connector_diagnostic(app, "hh-raise", "redirected", Some(&section));
        }
    }
    let may_press = !first.pressed;
    let Some(listed) = on_list(window, resume_id, LIST_URL, may_press).await else {
        return first;
    };
    if listed.code != "list_no_card" {
        return listed;
    }
    on_list(window, resume_id, FULL_LIST_URL, may_press)
        .await
        .unwrap_or(listed)
}

fn on_hh(window: &tauri::Webview) -> bool {
    window
        .url()
        .is_ok_and(|url| is_allowed_session_url("hh", url.as_str()))
}

pub async fn run_hh_raise(
    app: &AppHandle,
    request: HhRaiseRequest,
) -> Result<HhRaiseReport, String> {
    validate_request(&request)?;
    // The window is shared with the response flow: never navigate it mid-response.
    let Some(_running) = RunningGuard::take() else {
        return Ok(HhRaiseReport::of("busy"));
    };
    // Nor take the page away from a person signing in or passing a captcha.
    if is_session_window_on_screen(app, "hh") {
        return Ok(HhRaiseReport::of("busy"));
    }
    let label = session_window_label("hh").ok_or("unsupported_platform")?;
    let page = SessionWindowRequest {
        platform: "hh".into(),
        url: resume_url(&request.resume_id),
        layout: None,
        session_key: None,
        // Automatic raise: the window must never take focus from the candidate.
        background: true,
    };
    // Loaded anew every time: on a page left from an earlier run the press is
    // never confirmed (B868, every such log entry came from a page not reloaded).
    read_fresh_session_page(app, &page).await?;
    let window = app.get_webview(label).ok_or("session_window_missing")?;
    if !on_hh(&window) {
        return Ok(HhRaiseReport::of("foreign_page"));
    }
    let Answer {
        code, available, ..
    } = raise(app, &window, &request.resume_id).await;
    // Success is written too: without it the log cannot say how often the raise works.
    let event = if matches!(code.as_str(), "ok" | "too_early") {
        "done"
    } else {
        "failed"
    };
    let _ = append_connector_diagnostic(app, "hh-raise", event, Some(&code));
    Ok(HhRaiseReport {
        available_at: available.filter(|clock| code == "too_early" && is_clock(clock)),
        ..report_for(&code)
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn request(id: &str) -> HhRaiseRequest {
        HhRaiseRequest {
            resume_id: id.into(),
        }
    }

    #[test]
    fn accepts_only_bounded_hex_or_digit_ids() {
        assert!(validate_request(&request("0a1b2c3d4e5f")).is_ok());
        assert!(validate_request(&request("1234567")).is_ok());
        assert!(validate_request(&request(&"a".repeat(RESUME_ID_MAX))).is_ok());
        for bad in [
            "", "xyz", "ab/cd", "ab cd", "a\"b", "../1", "ab?x=1", "résumé",
        ] {
            assert!(validate_request(&request(bad)).is_err(), "{bad}");
        }
        assert!(validate_request(&request(&"a".repeat(RESUME_ID_MAX + 1))).is_err());
    }

    #[test]
    fn opens_the_resume_page_on_hh_only() {
        assert_eq!(resume_url("abc123"), "https://hh.ru/resume/abc123");
        assert!(is_allowed_session_url("hh", &resume_url("abc123")));
        assert!(!is_allowed_session_url(
            "hh",
            "https://hh.ru.evil.example/resume/abc123"
        ));
    }

    #[test]
    fn a_redirect_and_a_timeout_lead_to_the_list() {
        for code in ["redirected", "timeout_no_button", "timeout_unconfirmed"] {
            assert!(goes_to_list(code), "{code}");
        }
        for code in ["ok", "captcha", "logged_out", "error"] {
            assert!(!goes_to_list(code), "{code}");
        }
        assert_eq!(report_for("list_no_card").outcome, "no_resume");
        assert_eq!(report_for("timeout_no_button").outcome, "no_button");
    }

    #[test]
    fn logs_the_section_of_a_redirect_without_ids() {
        assert_eq!(
            section_code("/applicant/profile/me"),
            "from_applicant_profile_me"
        );
        assert_eq!(
            section_code("/applicant/resumes/0a1b2c"),
            "from_applicant_resumes"
        );
    }

    #[test]
    fn maps_page_answers_to_server_outcomes() {
        for known in ["ok", "captcha", "logged_out", "foreign_page", "too_early"] {
            assert_eq!(report_for(known), HhRaiseReport::of(known));
        }
        for other in [
            "error",
            "timeout_unconfirmed",
            "redirected",
            "script_error",
            "waiting",
        ] {
            assert_eq!(report_for(other), HhRaiseReport::of("error"), "{other}");
        }
    }

    #[test]
    fn accepts_only_a_strict_clock() {
        for good in ["00:00", "20:55", "23:59"] {
            assert!(is_clock(good), "{good}");
        }
        for bad in ["", "9:05", "24:00", "20:60", "20:5x", "20:555", "é0:55"] {
            assert!(!is_clock(bad), "{bad}");
        }
    }

    #[test]
    fn page_script_embeds_the_run_and_keeps_no_placeholder() {
        let script = page_script("abc123", Page::List, false);
        let code = script.split_once("(function").expect("script body").1;
        for placeholder in [
            SIGNED_IN_PLACEHOLDER,
            RESUME_ID_PLACEHOLDER,
            LIST_MODE_PLACEHOLDER,
            MAY_PRESS_PLACEHOLDER,
        ] {
            assert!(!code.contains(placeholder), "{placeholder}");
        }
        assert!(code.contains("mainmenu_applicantProfile"));
        assert!(code.contains("var resumeId = \"abc123\";"));
        assert!(code.contains("var listMode = true;"));
        assert!(code.contains("var mayPress = false;"));
    }

    #[test]
    fn names_why_the_time_ran_out() {
        let why = timeout_reason;
        assert_eq!(why(Page::Resume, false, Some(true)), "timeout_no_button");
        assert_eq!(why(Page::List, false, Some(true)), "timeout_no_button");
        assert_eq!(why(Page::List, false, Some(false)), "list_no_card");
        for page in [Page::Resume, Page::List] {
            assert_eq!(why(page, true, Some(false)), "timeout_unconfirmed");
            assert_eq!(why(page, false, None), "timeout_unseen");
        }
        assert_eq!(report_for("timeout_unseen").outcome, "error");
        assert!(is_timeout("list_no_card") && !is_timeout("captcha"));
    }

    #[test]
    fn reads_a_step_answer_without_the_optional_fields() {
        let step: StepResult = serde_json::from_str(r#"{"code":"ok"}"#).expect("shape");
        assert!(!step.pressed && step.card.is_none());
        let step: StepResult =
            serde_json::from_str(r#"{"code":"waiting","pressed":true,"card":false}"#)
                .expect("shape");
        assert!(step.pressed && step.card == Some(false));
    }

    #[test]
    fn raises_one_resume_at_a_time_and_never_beside_a_response() {
        let first = RunningGuard::take().expect("free");
        assert!(RunningGuard::take().is_none());
        drop(first);
        assert!(RunningGuard::take().is_some());
    }
}
