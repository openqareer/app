//! B922: Dayforce's form as the page script reads and fills it. Fixtures are
//! reduced from a public form (24.12.2026): same ids, classes and nesting.

use crate::ats_form_scripts::script;
use crate::hh_jsdom_harness::run_on;
use serde_json::{json, Value};

const INFO: &str = include_str!("ats_fixtures/dayforce_info.html");
const QUESTIONS: &str = include_str!("ats_fixtures/dayforce_questions.html");
const SUBMIT: &str = include_str!("ats_fixtures/dayforce_submit.html");
const PAGE: &str = "https://jobs.dayforcehcm.com/acme/site/jobs/1/apply/manualApplication?applicationSource=Manual";
const NOTICE: &str = "<div role=\"dialog\"><label><input type=\"checkbox\" id=\"agree\" test-id=\"client-privacy-policy-modal-agree-checkbox\"><span>I agree to the Privacy Statement</span></label><button test-id=\"client-privacy-policy-modal-save-button\" type=\"button\">Next</button></div>";

fn op(name: &str, argument: Value) -> String {
    script(name, &argument).unwrap()
}

/// The script as the window runs it: with the address the form was opened at.
fn placed(name: &str) -> String {
    let place = json!({
        "hosts": ["jobs.dayforcehcm.com"],
        "path": "/acme/site/jobs/1/apply/manualApplication",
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
fn the_first_page_is_read_without_the_past_jobs() {
    let Some(out) = run_on(INFO, PAGE, "", &[placed("read")]) else {
        return;
    };
    let form = parsed(&out, 0);
    let fields = brief(&form);
    // The code of the country goes with the phone and is not a question; the
    // state waits for the country, the past jobs for the resume.
    let labels: Vec<_> = fields
        .iter()
        .map(|field| (field.1, field.2, field.3))
        .collect();
    assert_eq!(
        labels,
        [
            ("Email Address", "text", true),
            ("Confirm Email Address", "text", true),
            ("First Name", "text", true),
            ("Mobile Phone Number", "text", true),
            ("Preferred Contact Method", "combobox", true),
            ("Country", "combobox", false),
            ("How did you hear about this job?", "combobox", true),
            // The attachment, not «Import Resume» at the top of the page.
            ("Resume Upload", "file", false),
            ("Cover Letter", "file", false),
            ("Additional Documents", "file", false),
        ]
    );
    assert_eq!(form["state"], "ready");
    assert_eq!(form["step"], "next");
}

#[test]
fn a_past_job_the_resume_did_not_fill_is_asked_and_stays_asked() {
    let file = json!({ "name": "cv.pdf", "type": "application/pdf", "base64": "dGVzdA==" });
    let resume = "id:jobPostingApplication_files_resume";
    let entries = json!({ "entries": [{ "key": resume, "value": "", "file": file }] });
    let title = "id:jobPostingApplication_workHistory_0_title";
    let answer = json!({ "entries": [{ "key": title, "value": "Tester" }] });
    let setup = "window.DataTransfer = class { constructor() { this.files = []; this.items = { add: (f) => this.files.push(f) }; } };
      document.querySelectorAll('input[type=file]').forEach((node) => Object.defineProperty(node, 'files', { value: [], writable: true }));
      document.querySelectorAll('input[type=file]').forEach((node) => node.addEventListener('change', () => { node.closest('.ant-form-item').querySelector('.ant-upload-list').textContent = 'cv.pdf'; }));
      document.getElementById('jobPostingApplication_workHistory_0_companyName').value = 'Acme';
      window.setTimeout = (f) => { queueMicrotask(f); };";
    let scripts = [
        op("fill", entries),
        op("job", json!(null)),
        placed("read"),
        op("fill", answer),
        op("job", json!(null)),
        placed("read"),
    ];
    let Some(out) = run_on(INFO, PAGE, setup, &scripts) else {
        return;
    };
    assert_eq!(parsed(&out, 1)["results"][resume], "set");
    for index in [2, 5] {
        let form = parsed(&out, index);
        let past: Vec<_> = brief(&form)
            .into_iter()
            .filter(|field| field.0.contains("workHistory"))
            .collect();
        assert_eq!(
            past,
            [(title, "Employment History: Position Title", "text", true)]
        );
    }
}

#[test]
fn a_phone_is_left_the_way_the_page_expects() {
    let phone = "id:jobPostingApplication_personalInfo_mobilePhone";
    let entries = json!({ "entries": [{ "key": phone, "value": "+351912345678" }] });
    let setup = "window.setTimeout = (f) => { queueMicrotask(f); };
      document.getElementById('jobPostingApplication_personalInfo_mobilePhone')
        .addEventListener('focusout', (e) => { e.target.value = e.target.value.replace('+351', ''); });";
    let scripts = [
        op("fill", entries),
        op("job", json!(null)),
        op("snapshot", json!(null)),
    ];
    let Some(out) = run_on(INFO, PAGE, setup, &scripts) else {
        return;
    };
    assert_eq!(parsed(&out, 1)["results"][phone], "set");
    assert_eq!(parsed(&out, 2)["values"][phone], "912345678");
}

#[test]
fn the_privacy_notice_is_a_page_of_its_own() {
    let html = format!("{INFO}{NOTICE}");
    let scripts = [placed("read"), placed("next")];
    let Some(out) = run_on(&html, PAGE, "", &scripts) else {
        return;
    };
    let form = parsed(&out, 0);
    assert_eq!(
        brief(&form),
        [(
            "id:agree",
            "I agree to the Privacy Statement",
            "checkbox",
            true
        )]
    );
    assert_eq!(
        form["fields"][0]["link"],
        "https://jobs.dayforcehcm.com/acme/site/clientPrivacyPolicy"
    );
    assert_eq!(parsed(&out, 1)["state"], "clicked");
    assert_eq!(
        out["clicks"].as_array().unwrap().len(),
        1,
        "only the notice's own button"
    );
}

#[test]
fn an_offer_of_text_messages_is_closed_with_no() {
    let html = format!("{INFO}<div test-id=\"sms-consent-dialog\"><input type=\"radio\" name=\"s\" value=\"yes\"><input type=\"radio\" name=\"s\" value=\"no\" checked></div><button id=\"save\" test-id=\"sms-consent-dialog-save-button\">Save</button>");
    let setup = "document.getElementById('save').addEventListener('click', () => document.querySelector('[test-id=\"sms-consent-dialog\"]').remove());";
    let scripts = [placed("read"), placed("read")];
    let Some(out) = run_on(&html, PAGE, setup, &scripts) else {
        return;
    };
    assert_eq!(parsed(&out, 0)["state"], "loading");
    assert_eq!(parsed(&out, 1)["state"], "ready");
    assert_eq!(out["clicks"], json!(["save"]));
    // With «yes» chosen nothing is pressed for the candidate.
    let yes = html
        .replace(" checked", "")
        .replace("value=\"yes\"", "value=\"yes\" checked");
    let out = run_on(&yes, PAGE, setup, &scripts).unwrap();
    assert_eq!(parsed(&out, 1)["state"], "loading");
    assert_eq!(out["clicks"], json!([]));
}

#[test]
fn an_offer_on_the_next_page_is_closed_while_the_app_waits_for_it() {
    let html = format!("{INFO}<div test-id=\"sms-consent-dialog\"><input type=\"radio\" name=\"s\" value=\"no\" checked></div><button id=\"save\" test-id=\"sms-consent-dialog-save-button\">Save</button>");
    let setup = "document.getElementById('save').addEventListener('click', () => document.querySelector('[test-id=\"sms-consent-dialog\"]').remove());";
    let place = json!({
        "hosts": ["jobs.dayforcehcm.com"],
        "path": "/acme/site/jobs/1/apply/manualApplication",
    });
    let argument = crate::ats_steps::moved_argument(place, &json!("/before|id:a"));
    let scripts = [op("moved", argument.clone()), op("moved", argument)];
    let Some(out) = run_on(&html, PAGE, setup, &scripts) else {
        return;
    };
    assert_eq!(parsed(&out, 0)["form"]["state"], "loading");
    assert_eq!(parsed(&out, 1)["form"]["state"], "ready");
    assert_eq!(out["clicks"], json!(["save"]));
}

#[test]
fn the_employers_questions_keep_their_words_and_choices() {
    let shifts =
        "name:jobPostingApplication_sections_0_questionnaire_questions_1_selectedOptionIds";
    let work = "name:sections,0,questionnaire,questions,0,selectedOption";
    let entries = json!({ "entries": [
        { "key": work, "value": "55" }, { "key": shifts, "value": "62" },
    ] });
    let setup = "window.setTimeout = (f) => { queueMicrotask(f); };";
    let scripts = [
        placed("read"),
        op("fill", entries),
        op("job", json!(null)),
        op("snapshot", json!(null)),
    ];
    let Some(out) = run_on(QUESTIONS, PAGE, setup, &scripts) else {
        return;
    };
    let form = parsed(&out, 0);
    let question = "Are you authorized to work in the United States for any employer?";
    let comment = format!("{question} Additional comments");
    assert_eq!(
        brief(&form),
        [
            (work, question, "radio", true),
            (
                "id:jobPostingApplication_sections_0_questionnaire_questions_0_answerFollowup",
                comment.as_str(),
                "text",
                true
            ),
            (
                shifts,
                "Which shifts can you work?",
                "checkbox_group",
                false
            ),
        ]
    );
    assert_eq!(parsed(&out, 2)["results"][work], "set");
    assert_eq!(parsed(&out, 2)["results"][shifts], "set");
    assert_eq!(parsed(&out, 3)["values"][work], "55");
    assert_eq!(parsed(&out, 3)["values"][shifts], "62");
}

#[test]
fn the_last_page_shows_what_is_accepted_and_sends_once() {
    let open = "document.querySelector('[test-id=\"application-submit\"]').disabled = false;";
    let scripts = [placed("read"), placed("submit"), placed("submit")];
    let Some(out) = run_on(SUBMIT, PAGE, open, &scripts) else {
        return;
    };
    let form = parsed(&out, 0);
    assert_eq!(form["step"], "submit");
    assert_eq!(
        brief(&form),
        [(
            "id:jobPostingApplication_userAcknowledged",
            "I certify that the answers given by me on this application are true, complete, and correct to the best of my knowledge. I agree to the Candidate Acknowledgement",
            "checkbox",
            true
        )]
    );
    assert_eq!(parsed(&out, 1)["state"], "clicked");
    assert_eq!(parsed(&out, 2)["state"], "already_submitted");
}

#[test]
fn a_long_acknowledgement_is_left_to_the_candidate() {
    let long = SUBMIT.replace("I certify", &format!("{}I certify", "Terms. ".repeat(80)));
    let open = "document.querySelector('[test-id=\"application-submit\"]').disabled = false;";
    let Some(out) = run_on(&long, PAGE, open, &[placed("read"), placed("submit")]) else {
        return;
    };
    assert_eq!(brief(&parsed(&out, 0)), []);
    assert_eq!(parsed(&out, 1)["state"], "captcha");
    assert_eq!(out["clicks"], json!([]));
}

#[test]
fn an_acknowledgement_without_its_words_is_left_to_the_candidate() {
    let words = "<p>I certify that the answers given by me on this application are true, complete, and correct to the best of my knowledge.</p>";
    let empty = SUBMIT.replace(words, "");
    assert_ne!(empty, SUBMIT);
    let open = "document.querySelector('[test-id=\"application-submit\"]').disabled = false;";
    let Some(out) = run_on(&empty, PAGE, open, &[placed("read"), placed("submit")]) else {
        return;
    };
    assert_eq!(brief(&parsed(&out, 0)), []);
    assert_eq!(parsed(&out, 1)["state"], "captcha");
    assert_eq!(out["clicks"], json!([]));
}

#[test]
fn past_jobs_are_asked_when_the_page_was_filled_without_a_resume() {
    let name = "id:jobPostingApplication_personalInfo_firstName";
    let scripts = [
        placed("read"),
        op(
            "fill",
            json!({ "entries": [{ "key": name, "value": "Anna" }] }),
        ),
        op("job", json!(null)),
        placed("read"),
    ];
    let setup = "window.setTimeout = (f) => { queueMicrotask(f); };";
    let Some(out) = run_on(INFO, PAGE, setup, &scripts) else {
        return;
    };
    let past = |index: usize| {
        brief(&parsed(&out, index))
            .into_iter()
            .filter(|field| field.0.contains("workHistory"))
            .count()
    };
    assert_eq!(parsed(&out, 2)["results"][name], "set");
    assert_eq!(past(0), 0);
    assert!(past(3) > 0);
}

#[test]
fn the_name_in_the_disability_survey_is_not_a_plain_name() {
    let survey = "<form test-id=\"disability-questionnaire-form\"><div class=\"ant-form-item\"><div class=\"ant-form-item-label\"><label for=\"survey_name\">Name</label></div><input id=\"survey_name\" type=\"text\"></div></form>";
    let page = "<div test-id=\"manual-application-dayforce-jobs\">";
    let html = SUBMIT.replace(page, &format!("{page}{survey}"));
    let Some(out) = run_on(&html, PAGE, "", &[placed("read")]) else {
        return;
    };
    assert_eq!(
        brief(&parsed(&out, 0))[0],
        (
            "id:survey_name",
            "Voluntary Self-Identification of Disability: Name",
            "text",
            false
        )
    );
}
