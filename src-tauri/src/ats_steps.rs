//! B787: list options read from the page, and the pages of a multi-step form.
//! «Next» is pressed only for values the candidate confirmed and the page still
//! holds; the sending button is never pressed here (see `ats_apply::submit_form`).

use crate::ats_apply::{
    current_target, note, page, place_of, poll, still_on_target, AtsFormState, Steady,
};
use crate::ats_model::{
    file_fields_of, form_report, is_id, listed, path_code, values_of, FormReport, Values,
};
use crate::ats_target::AtsTarget;
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::sync::Mutex;
use std::time::{Duration, Instant};
use tauri::{AppHandle, Manager};

const MENU_WAIT: Duration = Duration::from_secs(40);
const STEP_WAIT: Duration = Duration::from_secs(25);
/// A page may mark its fields refused for a moment while it checks the press.
const REFUSAL_HOLD: Duration = Duration::from_secs(2);
const KEYS_NOTED: usize = 12;
/// A page that kept all its fields and added some is taken as the next one only
/// after this: the old one may still be leaving.
const GROWN_HOLD: Duration = Duration::from_secs(8);

/// True once the same refusal has stood long enough to be the page's answer.
fn refusal_stands(since: &mut Option<(Instant, Value)>, answer: &Value, now: Instant) -> bool {
    if answer["state"] != "invalid" {
        *since = None;
        return false;
    }
    let keys = &answer["keys"];
    match since {
        Some((from, held)) if held == keys => now.duration_since(*from) >= REFUSAL_HOLD,
        _ => {
            *since = Some((now, keys.clone()));
            false
        }
    }
}

/// What the wait for the next page is asked with: the address the form was opened
/// at, without which a page's own notice is never closed, and the page before.
pub(crate) fn moved_argument(mut place: Value, signature: &Value) -> Value {
    place["signature"] = signature.clone();
    place
}

/// The press is answered: a check, a refusal that stands, or a next page that
/// has stopped drawing. The first change of the page is not its whole form yet.
fn arrived(
    steady: &Steady,
    refusal: &mut Option<(Instant, Value)>,
    answer: &Value,
    pressed: Instant,
    now: Instant,
) -> bool {
    let stands = refusal_stands(refusal, answer, now);
    match answer["state"].as_str() {
        Some("captcha") => true,
        Some("moved") => steady.settled(&answer["form"], now.duration_since(pressed)),
        Some("grown") => {
            let waited = now.duration_since(pressed);
            steady.settled(&answer["form"], waited) && waited >= GROWN_HOLD
        }
        _ => stands,
    }
}

/// Why the next page came as one the app cannot read, as a code and a field.
fn unread_reason(form: &Value, state: &str) -> Option<(String, String)> {
    if state == "ready" {
        return None;
    }
    let lost = form["lost"][0].as_str().map(key_code).unwrap_or_default();
    let code = match form["state"].as_str() {
        Some("ready") if form["unkeyed"].as_u64().unwrap_or(0) > 0 => "unkeyed",
        Some("loading") => "loading",
        _ => state,
    };
    Some((format!("next_form_{code}"), lost))
}

/// A field name as the diagnostics journal takes it; never a value.
pub(crate) fn key_code(key: &str) -> String {
    let name = key.split_once(':').map_or(key, |(_, name)| name);
    name.chars()
        .map(|c| c.to_ascii_lowercase())
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '_' {
                c
            } else {
                '-'
            }
        })
        .take(60)
        .collect()
}
const UNNAMED_NOTED: usize = 6;

/// `tag p:a,b s:c` of a component, one journal line a name: a line holds few letters.
fn part_names(part: &str) -> Vec<String> {
    part.split(' ')
        .flat_map(|group| match group.split_once(':') {
            Some((kind, names)) => names
                .split(',')
                .filter(|name| !name.is_empty())
                .map(|name| format!("{kind}-{name}"))
                .collect(),
            None => vec![group.to_string()],
        })
        .collect()
}

/// Fields nobody names, as the page draws them around, and the addresses the
/// page asked for its questions: tags and attribute names, never their words.
pub(crate) fn unnamed_notes(form: &Value) -> Vec<(&'static str, String)> {
    let fields = form["fields"].as_array().into_iter().flatten();
    let unnamed = fields
        .filter(|field| field["around"].is_array())
        .take(UNNAMED_NOTED);
    let levels = unnamed.flat_map(|field| {
        let shapes = field["around"].as_array().into_iter().flatten();
        let parts = field["parts"].as_array().into_iter().flatten();
        shapes
            .filter_map(Value::as_str)
            .enumerate()
            .map(|(level, shape)| ("field_around", key_code(&format!("{level}-{shape}"))))
            .chain(
                parts
                    .filter_map(Value::as_str)
                    .flat_map(part_names)
                    .map(|name| ("field_parts", key_code(&name))),
            )
    });
    let sources = form["sources"].as_array().into_iter().flatten();
    levels
        .chain(
            sources
                .filter_map(Value::as_str)
                // A path can carry an id or a token: only the words we know stay.
                .map(|path| ("field_source", path_code(&path_end(path)))),
        )
        .collect()
}

/// The journal code keeps few parts of a path; the last ones name the request.
fn path_end(path: &str) -> String {
    let parts: Vec<&str> = path.split('/').filter(|part| !part.is_empty()).collect();
    parts[parts.len().saturating_sub(4)..].join("/")
}

/// SmartRecruiters now and then leaves «Next» unanswered. The page is the same
/// one, so the step is pressed once more; «Submit» never goes this way.
pub(crate) fn presses_again(adapter: &str, state: Option<&str>) -> bool {
    adapter == "smartrecruiters" && state == Some("pending")
}

/// The section of past jobs for the journal: how many cards, buttons and fields
/// it shows and what it calls its parts. No word of the candidate goes with it.
pub(crate) fn section_notes(section: &Value) -> Vec<(&'static str, String)> {
    if !section.is_object() {
        return Vec::new();
    }
    let count = |name: &str| section[name].as_u64().unwrap_or(0);
    let shape = format!(
        "c{}-b{}-f{}-d{}",
        count("cards"),
        count("buttons"),
        count("fields"),
        count("dates")
    );
    let ids = section["ids"].as_array().into_iter().flatten();
    std::iter::once(("fill_section", shape))
        .chain(
            ids.filter_map(Value::as_str)
                .map(|id| ("fill_section_id", key_code(id))),
        )
        .collect()
}

/// Lists opened while the form is read; a longer form asks per field.
const MAX_MENUS: usize = 12;
const NEXT_REFUSALS: &[&str] = &[
    "captcha",
    "form_missing",
    "next_ambiguous",
    "next_disabled",
    "off_target",
];
const MAX_QUERY_CHARS: usize = 120;

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct OptionsRequest {
    pub vacancy_id: String,
    pub key: String,
    #[serde(default)]
    pub query: String,
}

#[derive(Debug, Clone, Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct NextRequest {
    pub vacancy_id: String,
    /// The candidate confirmed exactly these values of this page.
    pub confirmed: bool,
    pub values: Values,
}

#[derive(Debug, Clone, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct StepReport {
    /// moved | invalid | captcha | not_moved
    pub state: String,
    pub reason: Option<String>,
    pub invalid_keys: Vec<String>,
    /// The next page, once the form is on it.
    pub form: Option<FormReport>,
}

fn stopped(state: &str, reason: Option<&str>, keys: Vec<String>) -> StepReport {
    StepReport {
        state: state.to_string(),
        reason: reason.map(str::to_string),
        invalid_keys: keys,
        form: None,
    }
}

/// Keys of the lists whose options are not in the markup.
fn closed_menus(form: &Value) -> Vec<String> {
    form["fields"]
        .as_array()
        .into_iter()
        .flatten()
        .filter(|field| field["kind"] == "combobox" && field["options"] == json!([]))
        .filter_map(|field| field["key"].as_str().map(str::to_string))
        .take(MAX_MENUS)
        .collect()
}

fn merge_menus(mut form: Value, menus: &Value) -> Value {
    for field in form["fields"].as_array_mut().into_iter().flatten() {
        let key = field["key"].as_str().unwrap_or_default();
        if let Some(options) = menus[key].as_array().filter(|list| !list.is_empty()) {
            field["options"] = json!(options);
        }
    }
    form
}

async fn read_menus(app: &AppHandle, requests: Value) -> Result<Value, String> {
    page(app, "options", &json!({ "requests": requests })).await?;
    let job = poll(app, "job", &Value::Null, MENU_WAIT, |value| {
        value["done"] == true
    })
    .await?;
    if job["done"] != true {
        note(app, "options", "options_timeout");
    }
    menus_of(&job)
}

/// Lists read before the wait ran out are kept: one slow list costs only itself.
fn menus_of(job: &Value) -> Result<Value, String> {
    let results = &job["results"];
    if job["done"] != true && results.as_object().map_or(true, |read| read.is_empty()) {
        return Err("options_timeout".to_string());
    }
    Ok(results.clone())
}

/// The form with the options of its closed lists. A list that would not open
/// stays without options and is asked for by key.
pub(crate) async fn with_menus(app: &AppHandle, form: Value) -> Value {
    let keys = closed_menus(&form);
    if keys.is_empty() || form["captcha"] == true {
        return form;
    }
    let requests: Vec<Value> = keys.iter().map(|key| json!({ "key": key })).collect();
    match read_menus(app, json!(requests)).await {
        Ok(menus) => merge_menus(form, &menus),
        Err(reason) => {
            // A timeout is already written down where it happens.
            if reason != "options_timeout" {
                note(app, "options", &reason);
            }
            form
        }
    }
}

/// Options of one list, narrowed by what the candidate typed.
pub async fn read_options(app: &AppHandle, request: OptionsRequest) -> Result<Value, String> {
    if !is_id(&request.key) || request.query.chars().count() > MAX_QUERY_CHARS {
        return Err("ats_options_invalid".to_string());
    }
    let target = current_target(app, &request.vacancy_id)?;
    if !still_on_target(app, &target) {
        return Err("off_target".to_string());
    }
    let menus = read_menus(app, json!([{ "key": request.key, "query": request.query }])).await?;
    Ok(menus[request.key.as_str()].clone())
}

/// Why «Next» must not be pressed: the same double check as the last page.
fn next_refusal(
    request: &NextRequest,
    filled: Option<&Values>,
    now: &Values,
) -> Option<&'static str> {
    if !request.confirmed {
        return Some("not_confirmed");
    }
    let Some(first) = filled else {
        return Some("form_not_filled");
    };
    if first != &request.values {
        return Some("confirmed_values_differ");
    }
    (now != first).then_some("form_changed")
}

/// One press of «Next» and what the page became; no wait when nothing was pressed.
async fn press_next(app: &AppHandle, target: &AtsTarget) -> Result<(Value, Value), String> {
    let press = page(app, "next", &place_of(target)).await?;
    if press["state"] != "clicked" {
        return Ok((press, Value::Null));
    }
    let argument = moved_argument(place_of(target), &press["signature"]);
    let refusal = Mutex::new(None);
    let steady = Steady::default();
    let pressed = Instant::now();
    let last = poll(app, "moved", &argument, STEP_WAIT, move |value| {
        refusal
            .lock()
            .is_ok_and(|mut since| arrived(&steady, &mut since, value, pressed, Instant::now()))
    })
    .await?;
    Ok((press, last))
}

pub async fn next_step(app: &AppHandle, request: NextRequest) -> Result<StepReport, String> {
    let target = current_target(app, &request.vacancy_id)?;
    if !still_on_target(app, &target) {
        return Ok(stopped("not_moved", Some("off_target"), Vec::new()));
    }
    let now = values_of(&page(app, "snapshot", &Value::Null).await?);
    let state = app.state::<AtsFormState>();
    {
        let mut run = state.run.lock().map_err(|_| "form_state_unavailable")?;
        let filled = run.as_ref().and_then(|run| run.filled.as_ref());
        if let Some(reason) = next_refusal(&request, filled, &now) {
            return Ok(stopped("not_moved", Some(reason), Vec::new()));
        }
        // The check is spent: a second press needs a new fill of its own page.
        if let Some(run) = run.as_mut() {
            run.filled = None;
        }
    }
    let (mut press, mut last) = press_next(app, &target).await?;
    if presses_again(target.adapter, last["state"].as_str())
        && values_of(&page(app, "snapshot", &Value::Null).await?) == request.values
    {
        note(app, "next", "pressed_again");
        (press, last) = press_next(app, &target).await?;
    }
    if press["state"] != "clicked" {
        let reason = listed(press["state"].as_str(), NEXT_REFUSALS, "press_unknown");
        let state = if reason == "captcha" {
            "captcha"
        } else {
            "not_moved"
        };
        return Ok(stopped(state, Some(reason), Vec::new()));
    }
    note(
        app,
        "next",
        listed(
            last["state"].as_str(),
            &["moved", "grown", "invalid", "captcha"],
            "no_answer",
        ),
    );
    match last["state"].as_str() {
        Some("moved" | "grown") => {
            let form = with_menus(app, last["form"].clone()).await;
            if let Ok(mut run) = state.run.lock() {
                if let Some(run) = run.as_mut() {
                    run.file_fields = file_fields_of(&form);
                }
            }
            let report = form_report(&target, form, still_on_target(app, &target));
            if let Some((event, field)) = unread_reason(&report.form, &report.state) {
                note(app, &event, if field.is_empty() { "none" } else { &field });
            }
            for (event, detail) in unnamed_notes(&report.form) {
                note(app, event, &detail);
            }
            Ok(StepReport {
                form: Some(report),
                ..stopped("moved", None, Vec::new())
            })
        }
        Some("captcha") => Ok(stopped("captcha", None, Vec::new())),
        Some("invalid") => {
            let keys: Vec<String> = last["keys"]
                .as_array()
                .into_iter()
                .flatten()
                .filter_map(|key| key.as_str().map(str::to_string))
                .collect();
            for key in keys.iter().take(KEYS_NOTED) {
                note(app, "next_refused", &key_code(key));
            }
            Ok(stopped("invalid", None, keys))
        }
        _ => Ok(stopped("not_moved", Some("no_answer"), Vec::new())),
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn unnamed_fields_are_described_in_journal_codes() {
        let form = serde_json::json!({
            "fields": [{ "label": "Name" }, { "around": ["spl-input.id.class<p", "div"], "parts": ["sr-x p:label s:a"] }],
            "sources": ["/api/v1/postings/9f3a-token/questions"],
        });
        assert_eq!(
            super::unnamed_notes(&form),
            vec![
                ("field_around", "0-spl-input-id-class-p".to_string()),
                ("field_around", "1-div".to_string()),
                ("field_parts", "sr-x".to_string()),
                ("field_parts", "p-label".to_string()),
                ("field_parts", "s-a".to_string()),
                ("field_source", "v1_postings_x_questions".to_string()),
            ]
        );
        assert!(super::unnamed_notes(&serde_json::Value::Null).is_empty());
    }

    #[test]
    fn next_is_pressed_again_only_on_an_unchanged_smartrecruiters_page() {
        assert!(super::presses_again("smartrecruiters", Some("pending")));
        assert!(!super::presses_again("dayforce", Some("pending")));
        assert!(!super::presses_again("smartrecruiters", Some("moved")));
        assert!(!super::presses_again("smartrecruiters", Some("invalid")));
        assert!(!super::presses_again("smartrecruiters", None));
    }

    #[test]
    fn section_notes_carry_counts_and_test_ids_only() {
        let section = serde_json::json!({"cards": 2, "buttons": 3, "fields": 0, "dates": 4, "ids": ["Work-Card"]});
        assert_eq!(
            super::section_notes(&section),
            vec![
                ("fill_section", "c2-b3-f0-d4".to_string()),
                ("fill_section_id", "work-card".to_string()),
            ]
        );
        assert!(super::section_notes(&serde_json::Value::Null).is_empty());
    }

    use super::*;

    #[test]
    fn a_next_page_is_taken_once_it_stops_drawing() {
        let steady = Steady::default();
        let mut refusal = None;
        let start = Instant::now();
        let page = |state: &str, fields: usize| {
            let drawn: Vec<Value> = vec![json!({}); fields];
            json!({ "state": "moved", "form": { "state": state, "step": "next", "loaded": true, "fields": drawn } })
        };
        let mut ask = |value: &Value| arrived(&steady, &mut refusal, value, start, Instant::now());
        assert!(!ask(&page("loading", 1)));
        assert!(!ask(&page("ready", 3)));
        assert!(!ask(&page("ready", 10)));
        assert!(!ask(&page("ready", 10)));
        assert!(!ask(&page("ready", 10)));
        assert!(ask(&page("ready", 10)));
    }

    #[test]
    fn a_page_that_only_grew_is_waited_for_longer() {
        let steady = Steady::default();
        let mut refusal = None;
        let start = Instant::now();
        let grown = json!({ "state": "grown", "form": { "state": "ready", "step": "next", "loaded": true, "fields": [{}] } });
        let mut ask = |at: Instant| arrived(&steady, &mut refusal, &grown, start, at);
        assert!((0..6).all(|_| !ask(start)));
        assert!(ask(start + GROWN_HOLD));
    }

    #[test]
    fn a_next_page_that_is_not_read_names_why() {
        let loading = json!({ "state": "loading" });
        assert_eq!(
            unread_reason(&loading, "unreadable"),
            Some(("next_form_loading".to_string(), String::new()))
        );
        let lost = json!({ "state": "ready", "unkeyed": 1, "lost": ["id:State"] });
        assert_eq!(
            unread_reason(&lost, "unreadable"),
            Some(("next_form_unkeyed".to_string(), "state".to_string()))
        );
        assert_eq!(unread_reason(&lost, "ready"), None);
    }

    #[test]
    fn a_refusal_counts_only_while_the_marks_stay() {
        let start = Instant::now();
        let refused = json!({ "state": "invalid", "keys": ["id:city"] });
        let pending = json!({ "state": "pending" });
        let mut since = None;
        assert!(!refusal_stands(&mut since, &refused, start));
        assert!(!refusal_stands(&mut since, &pending, start + REFUSAL_HOLD));
        assert!(!refusal_stands(&mut since, &refused, start + REFUSAL_HOLD));
        assert!(refusal_stands(
            &mut since,
            &refused,
            start + REFUSAL_HOLD * 2
        ));
    }

    #[test]
    fn a_field_name_goes_to_the_journal_as_a_plain_code() {
        assert_eq!(
            key_code("id:hiring-manager-message-input"),
            "hiring-manager-message-input"
        );
        assert_eq!(
            key_code("name:candidate.coverLetterFile"),
            "candidate-coverletterfile"
        );
    }

    #[test]
    fn a_timeout_keeps_the_lists_already_read() {
        let partial = json!({ "done": false, "results": { "id:a": [] } });
        assert_eq!(menus_of(&partial), Ok(json!({ "id:a": [] })));
        let nothing = json!({ "done": false, "results": {} });
        assert_eq!(menus_of(&nothing), Err("options_timeout".to_string()));
        assert_eq!(menus_of(&Value::Null), Err("options_timeout".to_string()));
        assert_eq!(
            menus_of(&json!({ "done": true, "results": {} })),
            Ok(json!({}))
        );
    }

    #[test]
    fn only_closed_lists_are_opened_and_their_options_land_on_their_field() {
        let form = json!({ "fields": [
            { "key": "id:a", "kind": "combobox", "options": [] },
            { "key": "id:b", "kind": "select", "options": [] },
            { "key": "id:c", "kind": "combobox", "options": [{ "value": "x", "label": "x" }] },
        ] });
        assert_eq!(closed_menus(&form), ["id:a"]);
        let merged = merge_menus(form, &json!({ "id:a": [{ "value": "y", "label": "y" }] }));
        assert_eq!(merged["fields"][0]["options"][0]["label"], "y");
        assert_eq!(merged["fields"][2]["options"][0]["label"], "x");
    }

    #[test]
    fn a_page_is_left_only_with_confirmed_unchanged_values() {
        let values = |value: &str| Values::from([("id:a".to_string(), value.to_string())]);
        let request = |confirmed| NextRequest {
            vacancy_id: "v1".into(),
            confirmed,
            values: values("1"),
        };
        let ok = values("1");
        assert_eq!(next_refusal(&request(true), Some(&ok), &ok), None);
        assert!(next_refusal(&request(false), Some(&ok), &ok).is_some());
        assert!(next_refusal(&request(true), None, &ok).is_some());
        assert!(next_refusal(&request(true), Some(&ok), &values("2")).is_some());
    }
}
