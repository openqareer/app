//! B922: Paylocity's form as the page script reads and fills it. Fixtures are
//! reduced from a public form (24.12.2026): same ids, classes and nesting.

use crate::ats_form_scripts::script;
use crate::hh_jsdom_harness::run_on;
use serde_json::{json, Value};

const INFO: &str = include_str!("ats_fixtures/paylocity_info.html");
const QUESTIONS: &str = include_str!("ats_fixtures/paylocity_questions.html");
const IDENTITY: &str = include_str!("ats_fixtures/paylocity_identity.html");
const REVIEW: &str = include_str!("ats_fixtures/paylocity_review.html");
const PAGE: &str = "https://recruiting.paylocity.com/Recruiting/Jobs/Apply/1";

/// The page's own lists: one opens on a click, the other on a press and draws
/// only the rows in view.
const LISTS: &str = "let clock = 0, due = [];
  const later = (ms, run) => due.push({ at: clock + ms, run });
  window.setTimeout = (f, ms) => { clock += ms || 0; queueMicrotask(() => {
    const ready = due.filter((job) => job.at <= clock); due = due.filter((job) => job.at > clock);
    ready.forEach((job) => job.run()); f(); }); };
  const el = (id) => document.getElementById(id);
  const draw = (tag, id, role, names, take) => {
    const list = document.createElement(tag); list.id = id;
    const box = document.createElement('div'); box.className = 'pcty-input-select__menu-list'; list.append(box);
    let top = 0;
    const rows = () => { box.innerHTML = ''; names().slice(top, top + 2).forEach((name) => {
      const row = document.createElement('div'); row.setAttribute('role', role); row.textContent = name;
      row.addEventListener('click', () => { take(name); if (tag === 'ul') list.hidden = true; else list.remove(); }); box.append(row); }); };
    Object.defineProperty(box, 'clientHeight', { value: 2 });
    Object.defineProperty(box, 'scrollTop', { get: () => top, set: (to) => { top = Math.max(0, Math.min(to, names().length - 2)); rows(); } });
    rows(); document.body.append(list); return rows; };
  const sms = el('info.smsOptedIn');
  if (sms) sms.addEventListener('click', () => {
    draw('ul', sms.id + '__listbox', 'option', () => ['--', 'Yes'], (name) => { sms.querySelector('.rw-input').textContent = name; });
    sms.append(el(sms.id + '__listbox')); });
  const country = el('public-site-address-country');
  if (country) {
    const shown = country.closest('.pcty-input-select__input').previousElementSibling;
    let rows = () => {};
    const all = ['Albania', 'Portugal', 'Spain', 'United States', 'Zambia'];
    let deaf = false;
    country.addEventListener('focus', () => { deaf = true; });
    country.addEventListener('mousedown', () => { if (deaf) return; rows = draw('div', country.id + '-dropdown-list-container', 'listitem', () => all.filter((name) => name.includes(country.value)), (name) => { shown.textContent = name; country.value = ''; }); });
    // Narrows a moment after the typing.
    country.addEventListener('input', () => later(250, () => rows()));
    // The address is saved whole and late: a field written before the save wipes the last one.
    let last = null;
    document.querySelector('[data-automation-id=public-site-address]').addEventListener('input', (e) => {
      if (e.target === country) return;
      if (last && last.node !== e.target && clock - last.at < 400) last.node.value = '';
      last = { node: e.target, at: clock }; });
    country.addEventListener('keydown', (e) => { const list = el(country.id + '-dropdown-list-container'); if (e.key === 'Escape' && list) list.remove(); });
  }";

fn op(name: &str, argument: Value) -> String {
    script(name, &argument).unwrap()
}

fn read() -> String {
    op("read", json!(null))
}

fn press(name: &str) -> String {
    let place = json!({
        "hosts": ["recruiting.paylocity.com"],
        "path": "/Recruiting/Jobs/Apply/1",
    });
    op(name, place)
}

fn parsed(value: &Value, index: usize) -> Value {
    serde_json::from_str(value["results"][index].as_str().unwrap()).unwrap()
}

fn brief(form: &Value) -> Vec<(&str, &str, &str, bool)> {
    let fields = form["fields"].as_array().unwrap().iter();
    fields
        .map(|field| {
            (
                field["key"].as_str().unwrap(),
                field["label"].as_str().unwrap(),
                field["kind"].as_str().unwrap(),
                field["required"] == true,
            )
        })
        .collect()
}

#[test]
fn the_first_page_asks_for_what_the_resume_does_not_carry() {
    let Some(out) = run_on(INFO, PAGE, "", &[read()]) else {
        return;
    };
    let form = parsed(&out, 0);
    // Past jobs are in the resume: only what the page will not go on without is asked.
    // The rest of the address depends on the country and waits for it.
    assert_eq!(
        brief(&form),
        [
            ("id:btn-resume", "Resume", "file", false),
            ("id:info.firstName", "First Name", "text", true),
            ("id:info.lastName", "Last Name", "text", true),
            ("id:info.email", "Email Address", "text", true),
            ("id:info.cellPhone", "Mobile Number", "text", false),
            ("id:info.phone", "Home Phone Number", "text", false),
            (
                "id:info.smsOptedIn",
                "We may use SMS during the hiring process. Do you give us permission to text you?",
                "combobox",
                true
            ),
            (
                "id:public-site-address-country",
                "Country",
                "combobox",
                true
            ),
            (
                "id:info.minimumDesiredSalary",
                "Minimum Desired Salary",
                "text",
                false
            ),
            (
                "id:info.maximumDesiredSalary",
                "Maximum Desired Salary",
                "text",
                false
            ),
            (
                "id:info.dateAvailableToStart",
                "Available to Start",
                "text",
                false
            ),
            ("id:btn-coverLetter", "Cover Letter", "file", false),
            (
                "id:workHistory.companyName.0",
                "Work History 1: Company Name",
                "text",
                true
            ),
        ]
    );
    assert_eq!(form["state"], "ready");
    assert_eq!(form["step"], "next");
}

#[test]
fn a_list_drawn_by_rows_is_read_whole_and_the_address_follows_the_country() {
    let requests = json!({ "requests": [
        { "key": "id:info.smsOptedIn" }, { "key": "id:public-site-address-country" },
    ] });
    let entries = json!({ "entries": [
        { "key": "id:info.smsOptedIn", "value": "Yes" },
        { "key": "id:public-site-address-country", "value": "Spain" },
        { "key": "id:public-site-address-address-1", "value": "Test street 1" },
        { "key": "id:public-site-address-city", "value": "Test city" },
    ] });
    let scripts = [
        op("snapshot", json!(null)),
        op("options", requests),
        op("job", json!(null)),
        op("fill", entries),
        op("job", json!(null)),
        op("snapshot", json!(null)),
        read(),
    ];
    let Some(out) = run_on(INFO, PAGE, LISTS, &scripts) else {
        return;
    };
    // The page's own hint is not an answer.
    assert_eq!(parsed(&out, 0)["values"]["id:info.smsOptedIn"], "");
    let labels = |key: &str| -> Vec<String> {
        let list = parsed(&out, 2)["results"][key].clone();
        let list = list.as_array().unwrap().iter();
        list.map(|option| option["label"].as_str().unwrap().to_string())
            .collect()
    };
    assert_eq!(labels("id:info.smsOptedIn"), ["Yes"]);
    assert_eq!(
        labels("id:public-site-address-country"),
        ["Albania", "Portugal", "Spain", "United States", "Zambia"]
    );
    let results = parsed(&out, 4)["results"].clone();
    assert_eq!(results["id:info.smsOptedIn"], "set");
    assert_eq!(results["id:public-site-address-country"], "set");
    assert_eq!(results["id:public-site-address-address-1"], "set");
    let values = parsed(&out, 5)["values"].clone();
    assert_eq!(values["id:info.smsOptedIn"], "Yes");
    assert_eq!(values["id:public-site-address-country"], "Spain");
    assert_eq!(values["id:public-site-address-address-1"], "Test street 1");
    assert_eq!(values["id:public-site-address-city"], "Test city");
    assert_eq!(values["id:public-site-address-us-state"], "");
    let form = parsed(&out, 6);
    let address: Vec<_> = brief(&form)
        .into_iter()
        .filter(|field| field.0.contains("site-address"))
        .map(|field| (field.1, field.2, field.3))
        .collect();
    assert_eq!(
        address,
        [
            ("Country", "combobox", true),
            ("Address Line 1", "text", true),
            ("Address Line 2", "text", false),
            ("City", "text", true),
            ("County", "text", true),
            ("State", "combobox", true),
            ("Zip Code", "text", true),
        ]
    );
}

#[test]
fn the_resume_goes_in_without_letting_the_page_rewrite_the_answers() {
    let file = json!({ "name": "cv.pdf", "type": "application/pdf", "base64": "dGVzdA==" });
    let entries = json!({ "entries": [{ "key": "id:btn-resume", "value": "", "file": file }] });
    let setup = "window.DataTransfer = class { constructor() { this.files = []; this.items = { add: (f) => this.files.push(f) }; } };
      Object.defineProperty(document.getElementById('btn-resume'), 'files', { value: [], writable: true });
      window.setTimeout = (f) => { queueMicrotask(f); };";
    let scripts = [op("fill", entries), op("job", json!(null))];
    let Some(out) = run_on(INFO, PAGE, setup, &scripts) else {
        return;
    };
    assert_eq!(parsed(&out, 1)["results"]["id:btn-resume"], "set");
    assert_eq!(
        out["clicks"],
        json!(["useAttachedResumeToFillOutApplication"])
    );
}

#[test]
fn the_employers_questions_keep_their_words_and_choices() {
    let Some(out) = run_on(QUESTIONS, PAGE, "", &[read()]) else {
        return;
    };
    let form = parsed(&out, 0);
    let fields = brief(&form);
    assert_eq!(
        fields[0],
        (
            "name:multiQuestionAnswer1046053",
            "Are you over the age of 18?",
            "radio",
            true
        )
    );
    assert_eq!(
        fields[1],
        (
            "name:multiQuestionAnswer1046054",
            "Desired Status:",
            "checkbox_group",
            true
        )
    );
    assert_eq!(fields[3].0, "id:screener-question-3-textarea");
    assert!(fields[3].1.starts_with("If you have gone by another name"));
    assert!(fields[3].3);
    assert_eq!(fields.len(), 4);
    assert_eq!(form["fields"][1]["options"][2]["value"], "On-Call");
}

#[test]
fn a_question_with_one_checkbox_is_asked_with_its_words() {
    let html = QUESTIONS.replace("type=\"radio\"", "type=\"checkbox\"").replace(
        "<input id=\"multiQuestionAnswer1046053_1\" name=\"multiQuestionAnswer1046053\" type=\"checkbox\"><label for=\"multiQuestionAnswer1046053_1\">No</label>",
        "",
    );
    let Some(out) = run_on(&html, PAGE, "", &[read()]) else {
        return;
    };
    let form = parsed(&out, 0);
    assert_eq!(
        brief(&form)[0],
        (
            "id:multiQuestionAnswer1046053_0",
            "Are you over the age of 18? Yes",
            "checkbox",
            true
        )
    );
}

#[test]
fn a_voluntary_question_is_named_and_never_required() {
    let Some(out) = run_on(IDENTITY, PAGE, "", &[read()]) else {
        return;
    };
    assert_eq!(
        brief(&parsed(&out, 0)),
        [(
            "id:ethnicityOptions",
            "What is your ethnic/racial identity?",
            "combobox",
            false
        )]
    );
}

#[test]
fn a_refused_field_is_named_by_the_mark_on_its_block() {
    let setup = "document.getElementById('btn-submit').addEventListener('click', () => {
      document.getElementById('info.email').closest('.form-group').classList.add('form-error'); });";
    let scripts = [press("next"), op("moved", json!({ "signature": "" }))];
    let Some(out) = run_on(INFO, PAGE, setup, &scripts) else {
        return;
    };
    let pressed = parsed(&out, 0);
    assert_eq!(pressed["state"], "clicked");
    let after = op("moved", json!({ "signature": pressed["signature"] }));
    let out = run_on(INFO, PAGE, setup, &[press("next"), after]).unwrap();
    assert_eq!(
        parsed(&out, 1),
        json!({ "state": "invalid", "keys": ["id:info.email"] })
    );
}

#[test]
fn the_last_page_shows_what_is_accepted_and_sends_once() {
    let scripts = [read(), press("submit"), press("submit")];
    let Some(out) = run_on(REVIEW, PAGE, "", &scripts) else {
        return;
    };
    let form = parsed(&out, 0);
    assert_eq!(form["step"], "submit");
    assert_eq!(form["submitLabel"], "Submit");
    assert_eq!(
        brief(&form)[1],
        (
            "id:applyAcknowledgement",
            "By submitting your application you hereby certify that the facts set forth in the above employment application are true and complete to the best of your knowledge. I have read and accept the above acknowledgement",
            "checkbox",
            true
        )
    );
    assert_eq!(parsed(&out, 1)["state"], "clicked");
    assert_eq!(parsed(&out, 2)["state"], "already_submitted");
}

#[test]
fn a_signature_or_a_long_acknowledgement_is_left_to_the_candidate() {
    let signed = REVIEW.replace(
        "<span><div",
        "<span><div id=\"pcty-wr-esignature\"></div><div",
    );
    assert_ne!(signed, REVIEW);
    let long = REVIEW.replace(
        "By submitting",
        &format!("{} By submitting", "Terms. ".repeat(80)),
    );
    // The words are gone, or an empty block stands in their place.
    let (before, rest) = REVIEW.split_once("By submitting").unwrap();
    let (_, after) = rest.split_once("</div>").unwrap();
    let empty = format!("{before}<p></p></div>{after}");
    let gone = empty.replace(
        "<div class=\"col-xs-12\" style=\"font-size: 14px; line-height: 1.4;\"><p></p></div>",
        "",
    );
    assert_ne!(gone, empty);
    for html in [signed, long, empty, gone] {
        let Some(out) = run_on(&html, PAGE, "", &[press("submit"), read()]) else {
            return;
        };
        assert_eq!(parsed(&out, 0)["state"], "captcha");
        // Never asked in the app cut short.
        let asked = parsed(&out, 1)
            .to_string()
            .contains("id:applyAcknowledgement");
        assert_eq!(asked, html.contains("pcty-wr-esignature"));
        assert_eq!(out["clicks"], json!([]));
    }
}
