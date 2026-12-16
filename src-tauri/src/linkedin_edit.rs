//! B802: «О себе» of the candidate's own LinkedIn profile, changed in their
//! LinkedIn session only after they pressed «Применить» (owner, 15.12: never in
//! the background, never on a schedule), and counted as applied only when a
//! freshly opened form shows the text back.
//!
//! LinkedIn's edit form has not been captured yet (see `linkedin_edit_scripts`),
//! so a release build writes only while the local file
//! `diagnostics/linkedin-edit-live` exists: that is the live check with the
//! owner. After it confirms the form, the gate goes away.

use crate::connector_session::{
    append_connector_diagnostic, eval_json, is_session_window_on_screen, is_transient_eval_error,
    open_session_window, pace_linkedin_navigation, session_route_is_stale, session_window_label,
    SessionWindowRequest,
};
use crate::hh_apply::wait_for;
use crate::hh_resume_edit::{field_text, HhResumeEditReport as EditReport};
use crate::linkedin_edit_scripts::{
    edit_link_script, fill_script, read_script, save_script, saved_script,
};
use serde::Deserialize;
use std::collections::VecDeque;
use std::sync::Mutex;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Manager, Url, Webview};

const PROFILE_URL: &str = "https://www.linkedin.com/in/me/";
const ABOUT_MAX_UTF16: usize = 2_600;
const STEP_POLL: Duration = Duration::from_millis(500);
const PAGE_WAIT: Duration = Duration::from_secs(30);
const SAVE_WAIT: Duration = Duration::from_secs(20);
/// The pause between sections, whoever asks.
const EDIT_MIN_GAP: Duration = Duration::from_secs(30);
/// A person presses «Применить» a few times a day; the ceiling holds here, in
/// Rust, so no script in the app can press it in a loop.
const EDIT_MAX_IN_WINDOW: usize = 6;
const EDIT_WINDOW: Duration = Duration::from_secs(12 * 60 * 60);
const LIVE_FLAG: &str = "linkedin-edit-live";
/// The next document is the one without this mark; the old one keeps
/// answering until WebKit commits the navigation.
const MARK_OLD: &str = "(function(){window.__oqOld=1;return true;})()";
const IS_NEW: &str = "!window.__oqOld&&document.readyState!=='loading'";
const SECTION_ABOUT: &str = "about";

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LinkedinEditRequest {
    /// Only `about`; every other section keeps «Скопировать» and «Выполнено».
    pub section: String,
    pub text: String,
    /// The section as the import read it; another text on LinkedIn is not replaced.
    pub was: String,
    /// `<slug>` of the imported profile (`/in/<slug>`): another account is not edited.
    pub profile: String,
}

#[derive(Debug, Deserialize)]
struct Answer {
    code: String,
    value: Option<String>,
}

#[derive(Default)]
struct Pace {
    running: bool,
    last: Option<Instant>,
    started: VecDeque<Instant>,
    /// LinkedIn asked for a security check: no more writes for a window.
    checked: Option<Instant>,
}

static PACE: Mutex<Pace> = Mutex::new(Pace {
    running: false,
    last: None,
    started: VecDeque::new(),
    checked: None,
});

fn pause_after_check() {
    PACE.lock()
        .unwrap_or_else(|poisoned| poisoned.into_inner())
        .checked = Some(Instant::now());
}

/// One edit at a time; the gap is counted from the end of the previous edit.
struct Running(Duration);

impl Running {
    fn take() -> Result<Self, &'static str> {
        let mut pace = PACE.lock().unwrap_or_else(|poisoned| poisoned.into_inner());
        if pace.running {
            return Err("linkedin_busy");
        }
        if pace.checked.is_some_and(|at| at.elapsed() < EDIT_WINDOW) {
            return Err("check_pause");
        }
        pace.started.retain(|at| at.elapsed() < EDIT_WINDOW);
        if pace.started.len() >= EDIT_MAX_IN_WINDOW {
            return Err("edit_limit");
        }
        pace.started.push_back(Instant::now());
        pace.running = true;
        let wait = pace
            .last
            .map(|at| EDIT_MIN_GAP.saturating_sub(at.elapsed()))
            .unwrap_or_default();
        Ok(Self(wait))
    }
}

impl Drop for Running {
    fn drop(&mut self) {
        let mut pace = PACE.lock().unwrap_or_else(|poisoned| poisoned.into_inner());
        pace.running = false;
        pace.last = Some(Instant::now());
    }
}

fn is_enabled(app: &AppHandle) -> bool {
    cfg!(debug_assertions)
        || app.path().app_local_data_dir().is_ok_and(|root| {
            std::fs::symlink_metadata(root.join("diagnostics").join(LIVE_FLAG))
                .is_ok_and(|meta| meta.is_file())
        })
}

/// The sections «Применить» may be shown for; empty while the write is closed.
pub fn editable_sections(app: &AppHandle) -> Vec<&'static str> {
    if is_enabled(app) {
        vec![SECTION_ABOUT]
    } else {
        Vec::new()
    }
}

/// The candidate's LinkedIn window, built off screen when there is none yet.
async fn session_webview(app: &AppHandle) -> Result<Webview, &'static str> {
    let label = session_window_label("linkedin").ok_or("session_window_not_opened")?;
    let proxy = crate::session_proxy(app, PROFILE_URL).await;
    if !session_route_is_stale(app, label, proxy.as_ref()) {
        if let Some(window) = app.get_webview(label) {
            return Ok(window);
        }
    }
    tokio::time::sleep(pace_linkedin_navigation(app)).await;
    let page = SessionWindowRequest {
        platform: "linkedin".into(),
        url: PROFILE_URL.into(),
        layout: None,
        session_key: None,
        background: true,
    };
    if !open_session_window(app, &page, proxy).await.opened {
        return Err("session_window_not_opened");
    }
    app.get_webview(label).ok_or("session_window_not_opened")
}

fn validate(request: &LinkedinEditRequest) -> Result<String, String> {
    if request.section != SECTION_ABOUT {
        return Err("section_unsupported".into());
    }
    let text = field_text(&request.text);
    if !is_profile_slug(request.profile.trim())
        || request.was.len() > ABOUT_MAX_UTF16 * 4
        || text.is_empty()
        || text.encode_utf16().count() > ABOUT_MAX_UTF16
    {
        return Err("edit_invalid".into());
    }
    Ok(text)
}

/// `<slug>` of `/in/<slug>`: it goes into an address, so nothing that could
/// change the path, the query or the host.
fn is_profile_slug(slug: &str) -> bool {
    !slug.is_empty()
        && slug.len() <= 200
        && !slug.starts_with('.')
        && slug
            .chars()
            .all(|c| c.is_alphanumeric() || matches!(c, '-' | '_' | '.' | '%'))
}

/// The form address comes from a page: only the «О себе» form of the imported
/// profile on linkedin.com passes.
fn form_url(raw: &str, profile: &str) -> Result<Url, &'static str> {
    let url = about_form(raw).ok_or("layout_unknown")?;
    let expected = Url::parse(&format!("https://www.linkedin.com/in/{}/", profile.trim()))
        .map_err(|_| "account_mismatch")?;
    let slug = |url: &Url| url.path().split('/').nth(2).map(str::to_lowercase);
    if slug(&url) == slug(&expected) {
        Ok(url)
    } else {
        Err("account_mismatch")
    }
}

fn about_form(raw: &str) -> Option<Url> {
    let url = Url::parse(raw).ok()?;
    let segments: Vec<&str> = url
        .path()
        .split('/')
        .filter(|part| !part.is_empty())
        .collect();
    let on_form = matches!(
        segments.as_slice(),
        ["in", _, "edit", "forms", "summary", _]
    );
    (url.scheme() == "https" && url.host_str() == Some("www.linkedin.com") && on_form)
        .then_some(url)
}

async fn open(app: &AppHandle, window: &Webview, url: Url) -> Result<(), String> {
    tokio::time::sleep(pace_linkedin_navigation(app)).await;
    // A page that cannot be marked (blank, mid-load) has no old answers either.
    let _ = eval_json(window, MARK_OLD).await;
    window
        .navigate(url)
        .map_err(|_| "page_load_failed".to_string())?;
    let deadline = tokio::time::Instant::now() + PAGE_WAIT;
    while tokio::time::Instant::now() < deadline {
        tokio::time::sleep(STEP_POLL).await;
        if eval_json(window, IS_NEW)
            .await
            .is_ok_and(|raw| raw == "true")
        {
            return Ok(());
        }
    }
    Err("page_load_failed".into())
}

/// Polls a reading script; `Err` carries the page's own answer.
async fn read(window: &Webview, script: &str) -> Result<String, String> {
    let deadline = tokio::time::Instant::now() + PAGE_WAIT;
    loop {
        match eval_json(window, script).await {
            Ok(raw) => {
                let answer: Answer =
                    serde_json::from_str(&raw).map_err(|_| "script_error".to_string())?;
                match answer.code.as_str() {
                    "read" => return answer.value.ok_or_else(|| "script_error".into()),
                    "waiting" => {}
                    _ => return Err(answer.code),
                }
            }
            Err(error) if !is_transient_eval_error(&error) => return Err("script_error".into()),
            Err(_) => {}
        }
        if tokio::time::Instant::now() >= deadline {
            return Err("layout_unknown".into());
        }
        tokio::time::sleep(STEP_POLL).await;
    }
}

async fn expect(window: &Webview, script: &str, done: &str, late: &str) -> Result<(), String> {
    let limit = if done == "saved" {
        SAVE_WAIT
    } else {
        PAGE_WAIT
    };
    match wait_for(window, script, limit).await.as_str() {
        code if code == done => Ok(()),
        "timeout" => Err(late.into()),
        code => Err(code.into()),
    }
}

async fn apply(
    app: &AppHandle,
    window: &Webview,
    request: &LinkedinEditRequest,
    text: &str,
) -> Result<(), String> {
    let profile = Url::parse(PROFILE_URL).map_err(|_| "page_load_failed".to_string())?;
    open(app, window, profile).await?;
    let link = read(window, &edit_link_script()).await?;
    let form = form_url(&link, &request.profile)?;
    open(app, window, form.clone()).await?;
    expect(
        window,
        &fill_script(&field_text(&request.was), text),
        "field_set",
        "layout_unknown",
    )
    .await?;
    expect(
        window,
        &save_script(text),
        "save_clicked",
        "save_unavailable",
    )
    .await?;
    expect(window, &saved_script(), "saved", "no_confirmation").await?;
    open(app, window, form)
        .await
        .map_err(|_| "saved_unconfirmed".to_string())?;
    let shown = read(window, &read_script())
        .await
        .map_err(|_| "saved_unconfirmed".to_string())?;
    if field_text(&shown) == text {
        Ok(())
    } else {
        Err("not_kept".into())
    }
}

pub async fn run_linkedin_edit(
    app: &AppHandle,
    request: LinkedinEditRequest,
) -> Result<EditReport, String> {
    let text = validate(&request)?;
    if !is_enabled(app) {
        return Ok(EditReport::failed("form_not_confirmed"));
    }
    // The candidate is using the LinkedIn window (an unfinished application may
    // be in it): do not take the page from them.
    if is_session_window_on_screen(app, "linkedin") {
        return Ok(EditReport::failed("linkedin_window_open"));
    }
    let running = match Running::take() {
        Ok(running) => running,
        Err(code) => return Ok(EditReport::failed(code)),
    };
    tokio::time::sleep(running.0).await;
    let window = match session_webview(app).await {
        Ok(window) => window,
        Err(code) => return Ok(EditReport::failed(code)),
    };
    if is_session_window_on_screen(app, "linkedin") {
        return Ok(EditReport::failed("linkedin_window_open"));
    }
    let result = apply(app, &window, &request, &text).await;
    // The outcome code only: never the text or the profile.
    let code = result.as_ref().err().map_or("applied", String::as_str);
    if code == "captcha" {
        pause_after_check();
    }
    let _ = append_connector_diagnostic(app, "linkedin-edit", "result", Some(code));
    Ok(match result {
        Ok(()) => EditReport::applied(),
        Err(code) => EditReport::failed(&code),
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_only_about_within_linkedins_limit() {
        let request = |section: &str, text: &str| LinkedinEditRequest {
            section: section.into(),
            text: text.into(),
            was: String::new(),
            profile: "ivan".into(),
        };
        assert_eq!(
            validate(&request("about", " a\r\nb ")).as_deref(),
            Ok("a\nb")
        );
        for bad in ["headline", "experience", "skills", "languages"] {
            assert!(validate(&request(bad, "текст")).is_err());
        }
        assert!(validate(&request("about", " ")).is_err());
        for slug in ["", "../feed", "a/b", "a?x=1", "a#b", ".hidden", "a b"] {
            let bad = LinkedinEditRequest {
                profile: slug.into(),
                ..request("about", "текст")
            };
            assert!(validate(&bad).is_err(), "{slug}");
        }
        assert!(validate(&request("about", &"я".repeat(ABOUT_MAX_UTF16 + 1))).is_err());
    }

    #[test]
    fn opens_only_the_about_form_of_linkedin() {
        assert!(form_url(
            "https://www.linkedin.com/in/ivan/edit/forms/summary/new/",
            "Ivan"
        )
        .is_ok());
        assert_eq!(
            form_url(
                "https://www.linkedin.com/in/petr/edit/forms/summary/new/",
                "ivan"
            ),
            Err("account_mismatch")
        );
        for bad in [
            "https://www.linkedin.com/in/ivan/edit/intro/",
            "https://www.linkedin.com/in/ivan/edit/forms/position/1/",
            "https://www.linkedin.com.evil.example/in/ivan/edit/forms/summary/new/",
            "http://www.linkedin.com/in/ivan/edit/forms/summary/new/",
        ] {
            assert!(form_url(bad, "ivan").is_err(), "{bad}");
        }
    }

    /// One test for both rules: the pace is one for the whole process.
    #[test]
    fn runs_one_edit_at_a_time_and_stops_at_the_ceiling() {
        let first = Running::take().expect("free");
        assert_eq!(Running::take().err(), Some("linkedin_busy"));
        drop(first);
        let next = Running::take().expect("free again");
        assert!(next.0 > Duration::ZERO && next.0 <= EDIT_MIN_GAP);
        drop(next);
        for _ in 2..EDIT_MAX_IN_WINDOW {
            drop(Running::take().expect("within the ceiling"));
        }
        assert_eq!(Running::take().err(), Some("edit_limit"));
        pause_after_check();
        assert_eq!(Running::take().err(), Some("check_pause"));
    }
}
