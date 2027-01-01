use super::*;
use crate::hh_jsdom_harness::run_on;
use crate::site_vault::memory::MemoryVault;
use std::collections::VecDeque;
use std::sync::Mutex;

const HOST: &str = "signin-us.ultipro.com";
const SIGNUP: &str = include_str!("ats_fixtures/ukg_pro_signup.html");
const LOGIN: &str = include_str!("ats_fixtures/ukg_pro_login.html");
const EMAIL: &str = "maria.sokolova@openqareer.com";

/// Answers in order and notes what the vault held when the button was pressed.
struct FakePage<'a> {
    answers: Mutex<VecDeque<Result<Value, String>>>,
    asked: Mutex<Vec<String>>,
    vault: &'a MemoryVault,
    step_at_press: Mutex<Option<Step>>,
}

impl Page for &FakePage<'_> {
    async fn run(&self, operation: &str, argument: &Value) -> Result<Value, String> {
        assert_eq!(argument["password"].is_string(), operation == "enter");
        self.asked.lock().unwrap().push(operation.to_string());
        if operation == "press" {
            let step = self.vault.0.lock().unwrap().values().next().unwrap().step;
            *self.step_at_press.lock().unwrap() = Some(step);
        }
        self.answers.lock().unwrap().pop_front().unwrap()
    }
}

fn page<'a>(vault: &'a MemoryVault, answers: Vec<Result<Value, String>>) -> FakePage<'a> {
    FakePage {
        answers: Mutex::new(answers.into()),
        asked: Mutex::default(),
        vault,
        step_at_press: Mutex::default(),
    }
}

fn key() -> Key {
    Key {
        candidate: "c1".to_string(),
        host: HOST.to_string(),
        company: "Nordwind".to_string(),
    }
}

fn account_on<'a>(page: &'a FakePage<'a>) -> Account<'a, &'a FakePage<'a>> {
    Account {
        page,
        vault: page.vault,
        site: site_of("ukg_pro").unwrap(),
        key: key(),
        wait: Duration::ZERO,
    }
}

fn seen(stage: &str) -> Result<Value, String> {
    Ok(
        json!({ "state": "looked", "stage": stage, "check": false, "complained": false, "left": stage == "other" }),
    )
}

fn state(name: &str) -> Result<Value, String> {
    Ok(json!({ "state": name }))
}

fn kept(vault: &MemoryVault) -> Option<Record> {
    vault.get(&key()).unwrap()
}

fn vault_at(step: Step) -> MemoryVault {
    let vault = MemoryVault::default();
    let record = Record {
        email: EMAIL.to_string(),
        password: "kept-Password-1".to_string(),
        step,
    };
    vault.put(&key(), &record).unwrap();
    vault
}

#[tokio::test]
async fn the_password_is_kept_and_marked_before_the_only_press() {
    let vault = MemoryVault::default();
    let page = page(
        &vault,
        vec![
            seen("signup"),
            state("entered"),
            state("pressed"),
            state("off_host"),
        ],
    );
    assert_eq!(account_on(&page).register(EMAIL).await, Ok(Outcome::Moved));
    assert_eq!(*page.step_at_press.lock().unwrap(), Some(Step::Pressed));
    assert_eq!(kept(&vault).unwrap().step, Step::Active);
}

#[tokio::test]
async fn an_unknown_press_is_never_repeated() {
    let vault = MemoryVault::default();
    let first = page(
        &vault,
        vec![
            seen("signup"),
            state("entered"),
            Err("eval_timeout".to_string()),
        ],
    );
    assert_eq!(
        account_on(&first).register(EMAIL).await,
        Ok(Outcome::Unconfirmed)
    );
    let again = page(&vault, vec![seen("signup")]);
    assert_eq!(
        account_on(&again).register(EMAIL).await.unwrap_err(),
        "account_exists"
    );
    assert_eq!(*again.asked.lock().unwrap(), ["look"]);
}

#[tokio::test]
async fn a_button_that_was_not_pressed_keeps_the_same_password() {
    let vault = MemoryVault::default();
    let first = page(
        &vault,
        vec![seen("signup"), state("entered"), state("button_disabled")],
    );
    assert_eq!(
        account_on(&first).register(EMAIL).await.unwrap_err(),
        "account_not_pressed"
    );
    let password = kept(&vault).unwrap().password;
    let second = page(
        &vault,
        vec![
            seen("signup"),
            state("entered"),
            state("pressed"),
            seen("other"),
        ],
    );
    assert_eq!(
        account_on(&second).register(EMAIL).await,
        Ok(Outcome::Moved)
    );
    assert_eq!(kept(&vault).unwrap().password, password);
}

#[tokio::test]
async fn a_check_stops_before_the_password() {
    let vault = MemoryVault::default();
    let page = page(
        &vault,
        vec![Ok(
            json!({ "state": "looked", "stage": "signup", "check": true }),
        )],
    );
    assert_eq!(
        account_on(&page).register(EMAIL).await.unwrap_err(),
        "account_check_needed"
    );
    assert!(kept(&vault).is_none());
}

#[tokio::test]
async fn one_refused_password_is_not_tried_again() {
    let vault = vault_at(Step::Active);
    let complaint =
        Ok(json!({ "state": "looked", "stage": "login", "check": false, "complained": true }));
    let first = page(
        &vault,
        vec![seen("login"), state("entered"), state("pressed"), complaint],
    );
    assert_eq!(account_on(&first).sign_in().await, Ok(Outcome::Complained));
    let again = page(&vault, vec![]);
    assert_eq!(
        account_on(&again).sign_in().await.unwrap_err(),
        "account_password_refused"
    );
    assert!(again.asked.lock().unwrap().is_empty());
}

#[tokio::test]
async fn a_check_beside_a_complaint_does_not_undo_the_refusal() {
    let vault = vault_at(Step::Active);
    let both =
        Ok(json!({ "state": "looked", "stage": "login", "check": true, "complained": true }));
    let page = page(
        &vault,
        vec![seen("login"), state("entered"), state("pressed"), both],
    );
    assert_eq!(account_on(&page).sign_in().await, Ok(Outcome::Complained));
    assert_eq!(kept(&vault).unwrap().step, Step::Refused);
}

#[tokio::test]
async fn a_half_loaded_page_is_not_a_success() {
    let vault = vault_at(Step::Active);
    let half = Ok(
        json!({ "state": "looked", "stage": "other", "check": false, "complained": false, "left": false }),
    );
    let page = page(
        &vault,
        vec![seen("login"), state("entered"), state("pressed"), half],
    );
    assert_eq!(account_on(&page).sign_in().await, Ok(Outcome::Unconfirmed));
}

#[tokio::test]
async fn signing_in_settles_an_account_nobody_confirmed() {
    let vault = vault_at(Step::Pressed);
    let page = page(
        &vault,
        vec![
            seen("login"),
            state("entered"),
            state("pressed"),
            state("off_host"),
        ],
    );
    assert_eq!(account_on(&page).sign_in().await, Ok(Outcome::Moved));
    assert_eq!(kept(&vault).unwrap().step, Step::Active);
}

#[tokio::test]
async fn an_account_never_created_is_not_signed_in() {
    let vault = vault_at(Step::Saved);
    let page = page(&vault, vec![]);
    assert_eq!(
        account_on(&page).sign_in().await.unwrap_err(),
        "account_missing"
    );
}

#[test]
fn signing_out_counts_as_another_candidate() {
    let bound = |key: &str| Ok(key.to_string());
    assert!(same_candidate(bound("c1"), "c1").is_ok());
    for other in [bound("c2"), Err("account_not_bound".to_string())] {
        assert_eq!(same_candidate(other, "c1").unwrap_err(), "account_changed");
    }
}

#[test]
fn only_a_created_account_has_a_password_to_show() {
    let site = site_of("ukg_pro").unwrap();
    let shown = |vault: &MemoryVault, who: &str| kept_record(vault, site, who, "Nordwind");
    assert_eq!(shown(&vault_at(Step::Active), "c1").unwrap().email, EMAIL);
    assert_eq!(
        shown(&vault_at(Step::Saved), "c1").unwrap_err(),
        "account_missing"
    );
    assert_eq!(
        shown(&vault_at(Step::Active), "c2").unwrap_err(),
        "account_missing"
    );
}

/// The page script on the markup of the public pages.
fn on_page(
    html: &str,
    url: &str,
    setup: &str,
    steps: &[(&str, &str)],
) -> Option<(Vec<Value>, Value)> {
    let site = site_of("ukg_pro").unwrap();
    let scripts: Vec<String> = steps
        .iter()
        .map(|(operation, stage)| {
            let mut argument = site.argument(HOST);
            argument["stage"] = json!(stage);
            argument["email"] = json!(EMAIL);
            if *operation == "enter" {
                argument["password"] = json!("aB2!</script>\u{2028}x");
            }
            script(operation, &argument).unwrap()
        })
        .collect();
    let ran = run_on(html, url, setup, &scripts)?;
    let answers = ran["results"]
        .as_array()?
        .iter()
        .map(|raw| decode(&raw.to_string()))
        .collect();
    Some((answers, ran))
}

const LOADED: &str =
    "Object.defineProperty(document, 'readyState', { value: 'complete', configurable: true })";
const SIGNUP_URL: &str = "https://signin-us.ultipro.com/u/signup?state=x";

#[test]
fn both_ukg_pages_are_told_apart() {
    for (html, path, stage) in [
        (SIGNUP, "signup", "signup"),
        (LOGIN, "login", "login"),
        (LOGIN, "consent", "other"),
    ] {
        let url = format!("https://{HOST}/u/{path}?state=x");
        let Some((answers, _)) = on_page(html, &url, LOADED, &[("look", stage)]) else {
            return;
        };
        assert_eq!(
            answers[0],
            json!({ "state": "looked", "stage": stage, "check": false, "complained": false, "left": stage == "other" })
        );
    }
}

#[test]
fn the_script_enters_presses_once_and_returns_no_password() {
    let Some((answers, ran)) = on_page(
        SIGNUP,
        SIGNUP_URL,
        "",
        &[("enter", "signup"), ("press", "signup")],
    ) else {
        return;
    };
    assert_eq!(
        answers,
        [json!({ "state": "entered" }), json!({ "state": "pressed" })]
    );
    assert_eq!(ran["typed"], json!([EMAIL, "aB2!</script>\u{2028}x"]));
    assert_eq!(ran["clicks"], json!(["action"]));
    assert!(!ran["results"].to_string().contains("aB2!"));
}

#[test]
fn nothing_is_typed_where_the_page_is_not_the_expected_one() {
    let elsewhere = "document.forms[0].setAttribute('action', 'https://evil.example/u/signup')";
    let revealed = "document.querySelector('#password').type = 'text'";
    let redirected = "document.querySelector('[data-action-button-primary]').setAttribute('formaction', 'https://evil.example/')";
    let based = "document.head.innerHTML = '<base href=\"https://evil.example/\">'; document.forms[0].setAttribute('action', '/u/signup')";
    let in_address = "document.forms[0].setAttribute('method', 'get')";
    let elsewhere_owned = "document.querySelector('#password').setAttribute('form', 'other')";
    let doubled = "document.forms[0].append(document.querySelector('#password').cloneNode())";
    for (url, setup, wanted) in [
        (
            "https://signin-us.ultipro.com.evil.example/u/signup",
            "",
            "off_host",
        ),
        ("http://signin-us.ultipro.com/u/signup", "", "off_host"),
        ("https://signin-us.ultipro.com/u/login", "", "form_missing"),
        (SIGNUP_URL, elsewhere, "form_missing"),
        (SIGNUP_URL, redirected, "form_missing"),
        (SIGNUP_URL, based, "form_missing"),
        (SIGNUP_URL, in_address, "form_missing"),
        (SIGNUP_URL, elsewhere_owned, "form_missing"),
        (SIGNUP_URL, revealed, "form_missing"),
        (SIGNUP_URL, doubled, "form_missing"),
    ] {
        let Some((answers, ran)) = on_page(SIGNUP, url, setup, &[("enter", "signup")]) else {
            return;
        };
        assert_eq!(answers[0], json!({ "state": wanted }), "{url} {setup}");
        assert_eq!(ran["typed"], json!([]), "{url} {setup}");
    }
}

#[test]
fn a_check_and_a_complaint_are_seen() {
    let setup = "document.forms[0].insertAdjacentHTML('beforeend', '<div data-captcha-provider=\"x\"></div><span id=\"error-element-email\">taken</span>')";
    let Some((answers, _)) = on_page(SIGNUP, SIGNUP_URL, setup, &[("look", "signup")]) else {
        return;
    };
    assert_eq!(
        (&answers[0]["check"], &answers[0]["complained"]),
        (&json!(true), &json!(true))
    );
}
