//! B1013: an account on an employer site, created and used for the candidate.
//! The password is kept before the site hears it, the button that creates the
//! account is pressed once, and one refused password is never tried again.
//! Checks (CAPTCHA) stay with the candidate. The page learns only what it asks.

use crate::ats_apply::{note, FORM_WINDOW_LABEL};
use crate::ats_model::decode;
use crate::connector_session::{bound_account_key, eval_json, is_transient_eval_error};
use crate::site_password;
use crate::site_vault::{Key, Record, Step, SystemVault, Vault};
use serde::{Deserialize, Serialize};
use serde_json::{json, Value};
use std::future::Future;
use std::time::Duration;
use tauri::{AppHandle, Manager};

const PAGE_SCRIPT: &str = include_str!("site_account_page.js");
const OPERATIONS: &[&str] = &["look", "enter", "press"];
const ANSWER_WAIT: Duration = Duration::from_secs(20);
const POLL: Duration = Duration::from_millis(500);
const COMPANY_MAX: usize = 200;
const EMAIL_MAX: usize = 254;

/// One command at a time: two would press the same button twice.
#[derive(Default)]
pub struct SiteAccountState(tokio::sync::Mutex<()>);

struct Stage {
    path: &'static str,
    email: &'static str,
    password: &'static str,
}

/// Where a platform asks for the account. Hosts are exact: a password is never
/// typed on a neighbour of the name.
struct Site {
    platform: &'static str,
    hosts: &'static [&'static str],
    form: &'static str,
    button: &'static str,
    complaints: &'static str,
    signup: Stage,
    login: Stage,
}

const SITES: &[Site] = &[Site {
    // Read on the public page 31.12.2026: one sign-in host for many employers.
    platform: "ukg_pro",
    hosts: &["signin-us.ultipro.com"],
    form: r#"form[data-form-primary="true"]"#,
    button: r#"button[data-action-button-primary="true"]"#,
    complaints: r#"#prompt-alert, [id^="error-element-"]"#,
    signup: Stage {
        path: "/u/signup",
        email: r#"input[name="email"]"#,
        password: r#"input[name="password"][autocomplete="new-password"]"#,
    },
    login: Stage {
        path: "/u/login",
        email: r#"input[name="username"]"#,
        password: r#"input[name="password"][autocomplete="current-password"]"#,
    },
}];

impl Site {
    fn argument(&self, host: &str) -> Value {
        let stage = |stage: &Stage| {
            json!({
                "path": stage.path, "form": self.form, "button": self.button,
                "email": stage.email, "password": stage.password,
            })
        };
        json!({
            "host": host,
            "complaints": self.complaints,
            "stages": { "signup": stage(&self.signup), "login": stage(&self.login) },
        })
    }
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct AccountRequest {
    platform: String,
    company: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub struct RegisterRequest {
    platform: String,
    company: String,
    email: String,
}

/// What the site did after the press. `unconfirmed`: nothing was seen in time.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "snake_case")]
pub enum Outcome {
    Moved,
    Complained,
    CheckNeeded,
    Unconfirmed,
}

#[derive(Debug, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AccountView {
    /// `signup`, `login` or `other`.
    stage: String,
    check: bool,
    /// The step of the account kept on this Mac, if there is one.
    kept: Option<Step>,
}

fn site_of(platform: &str) -> Result<&'static Site, String> {
    SITES
        .iter()
        .find(|site| site.platform == platform)
        .ok_or_else(|| "account_platform_unknown".to_string())
}

fn is_plain(value: &str, max: usize) -> bool {
    !value.trim().is_empty() && value.len() <= max && !value.chars().any(char::is_control)
}

/// `<` and line separators cannot end the literal early.
fn literal(value: &Value) -> String {
    value
        .to_string()
        .replace('<', "\\u003c")
        .replace('\u{2028}', "\\u2028")
        .replace('\u{2029}', "\\u2029")
}

fn script(operation: &str, argument: &Value) -> Result<String, String> {
    if !OPERATIONS.contains(&operation) {
        return Err("account_operation_unknown".to_string());
    }
    Ok(PAGE_SCRIPT
        .replacen("__OQ_ACCOUNT_OP__", &literal(&json!(operation)), 1)
        .replacen("__OQ_ACCOUNT_ARG__", &literal(argument), 1))
}

/// The page as the steps below see it; the tests put a page of their own here.
pub trait Page {
    fn run(
        &self,
        operation: &str,
        argument: &Value,
    ) -> impl Future<Output = Result<Value, String>> + Send;
}

struct FormWindow<'a>(&'a AppHandle);

impl Page for FormWindow<'_> {
    async fn run(&self, operation: &str, argument: &Value) -> Result<Value, String> {
        let window = self
            .0
            .get_webview(FORM_WINDOW_LABEL)
            .ok_or("form_window_missing")?;
        eval_json(&window, &script(operation, argument)?)
            .await
            .map(|raw| decode(&raw))
    }
}

struct Account<'a, P: Page> {
    page: P,
    vault: &'a dyn Vault,
    site: &'static Site,
    key: Key,
    wait: Duration,
}

impl<P: Page> Account<'_, P> {
    async fn look(&self) -> Result<Value, String> {
        self.page
            .run("look", &self.site.argument(&self.key.host))
            .await
    }

    fn argument(&self, stage: &str, record: &Record) -> Value {
        let mut argument = self.site.argument(&self.key.host);
        argument["stage"] = json!(stage);
        argument["email"] = json!(record.email);
        argument
    }

    async fn expect_stage(&self, stage: &str) -> Result<(), String> {
        let seen = self.look().await?;
        if seen["state"] != "looked" || seen["stage"] != stage {
            return Err("account_page_other".to_string());
        }
        if seen["check"] == true {
            return Err("account_check_needed".to_string());
        }
        Ok(())
    }

    async fn enter(&self, stage: &str, record: &Record) -> Result<(), String> {
        let mut argument = self.argument(stage, record);
        argument["password"] = json!(record.password);
        let entered = self.page.run("enter", &argument).await?;
        if entered["state"] != "entered" {
            return Err("account_not_entered".to_string());
        }
        Ok(())
    }

    /// `Ok(false)`: the page itself said that the button was not pressed.
    async fn press(&self, stage: &str, record: &Record) -> Result<bool, String> {
        let pressed = self
            .page
            .run("press", &self.argument(stage, record))
            .await?;
        match pressed["state"].as_str() {
            Some("pressed") => Ok(true),
            Some(_) => Ok(false),
            None => Err("account_press_unknown".to_string()),
        }
    }

    async fn outcome(&self) -> Outcome {
        let deadline = tokio::time::Instant::now() + self.wait;
        loop {
            match self.look().await {
                // A complaint first: a check beside it does not undo a refused password.
                Ok(seen) if seen["complained"] == true => return Outcome::Complained,
                Ok(seen) if seen["check"] == true => return Outcome::CheckNeeded,
                Ok(seen) if seen["state"] == "off_host" => return Outcome::Moved,
                Ok(seen) if seen["left"] == true => return Outcome::Moved,
                Ok(_) => {}
                // The page is on its way to the next one.
                Err(error) if is_transient_eval_error(&error) => {}
                Err(_) => return Outcome::Unconfirmed,
            }
            if tokio::time::Instant::now() >= deadline {
                return Outcome::Unconfirmed;
            }
            tokio::time::sleep(POLL).await;
        }
    }

    fn keep(&self, record: &Record, step: Step) -> Result<Record, String> {
        let next = Record {
            step,
            ..record.clone()
        };
        self.vault.put(&self.key, &next)?;
        Ok(next)
    }

    /// A password that was kept but never sent is used again, not lost.
    fn fresh_record(&self, email: &str) -> Result<Record, String> {
        match self.vault.get(&self.key)? {
            Some(kept) if kept.step != Step::Saved => Err("account_exists".to_string()),
            Some(kept) if kept.email == email => Ok(kept),
            _ => {
                let record = Record {
                    email: email.to_string(),
                    password: site_password::generate()?,
                    step: Step::Saved,
                };
                self.vault.put(&self.key, &record)?;
                // An account whose password did not reach the keychain is lost at once.
                if self.vault.get(&self.key)?.as_ref() != Some(&record) {
                    return Err("vault_not_kept".to_string());
                }
                Ok(record)
            }
        }
    }

    async fn register(&self, email: &str) -> Result<Outcome, String> {
        self.expect_stage("signup").await?;
        let record = self.fresh_record(email)?;
        self.enter("signup", &record).await?;
        // Before the press: a crash in between must not press a second time.
        let record = self.keep(&record, Step::Pressed)?;
        match self.press("signup", &record).await {
            Ok(true) => {}
            Ok(false) => {
                self.keep(&record, Step::Saved)?;
                return Err("account_not_pressed".to_string());
            }
            Err(_) => return Ok(Outcome::Unconfirmed),
        }
        let outcome = self.outcome().await;
        if outcome == Outcome::Moved {
            self.keep(&record, Step::Active)?;
        }
        Ok(outcome)
    }

    async fn sign_in(&self) -> Result<Outcome, String> {
        let record = self.vault.get(&self.key)?.ok_or("account_missing")?;
        match record.step {
            Step::Saved => return Err("account_missing".to_string()),
            Step::Refused => return Err("account_password_refused".to_string()),
            Step::Pressed | Step::Active => {}
        }
        self.expect_stage("login").await?;
        self.enter("login", &record).await?;
        // Sites lock an account after a few wrong tries: until the site answers,
        // this try counts as refused, also across a crash.
        self.keep(&record, Step::Refused)?;
        match self.press("login", &record).await {
            Ok(true) => {}
            Ok(false) => {
                self.keep(&record, record.step)?;
                return Err("account_not_pressed".to_string());
            }
            Err(_) => return Ok(Outcome::Unconfirmed),
        }
        let outcome = self.outcome().await;
        match outcome {
            Outcome::Moved => self.keep(&record, Step::Active).map(|_| outcome),
            // The site asked for a check before it looked at the password.
            Outcome::CheckNeeded => self.keep(&record, record.step).map(|_| outcome),
            Outcome::Complained | Outcome::Unconfirmed => Ok(outcome),
        }
    }
}

/// The password of an account that was never created opens nothing: not shown.
#[cfg(any(target_os = "macos", test))]
fn kept_record(
    vault: &dyn Vault,
    site: &Site,
    candidate: &str,
    company: &str,
) -> Result<Record, String> {
    for host in site.hosts {
        let key = Key {
            candidate: candidate.to_string(),
            host: (*host).to_string(),
            company: company.to_string(),
        };
        if let Some(record) = vault.get(&key)?.filter(|record| record.step != Step::Saved) {
            return Ok(record);
        }
    }
    Err("account_missing".to_string())
}

/// The candidate comes from the session and the host from the window itself:
/// the cabinet page names only the platform and the employer.
fn account<'a>(
    app: &'a AppHandle,
    platform: &str,
    company: &str,
) -> Result<Account<'a, FormWindow<'a>>, String> {
    let site = site_of(platform)?;
    if !is_plain(company, COMPANY_MAX) {
        return Err("account_company_invalid".to_string());
    }
    let shown = app
        .get_webview(FORM_WINDOW_LABEL)
        .ok_or("form_window_missing")?
        .url()
        .map_err(|_| "form_window_missing")?;
    let host = site
        .hosts
        .iter()
        .find(|host| shown.scheme() == "https" && shown.host_str() == Some(host))
        .ok_or("account_page_other")?;
    Ok(Account {
        page: FormWindow(app),
        vault: &SystemVault,
        site,
        key: Key {
            candidate: bound_account_key(app)?,
            host: (*host).to_string(),
            company: company.trim().to_string(),
        },
        wait: ANSWER_WAIT,
    })
}

fn report(app: &AppHandle, event: &str, platform: &str, result: &Result<Outcome, String>) {
    let what = match result {
        Ok(outcome) => format!("{outcome:?}").to_ascii_lowercase(),
        Err(code) => code.clone(),
    };
    note(app, event, &format!("{platform}_{what}"));
}

pub async fn look(app: &AppHandle, request: AccountRequest) -> Result<AccountView, String> {
    let account = account(app, &request.platform, &request.company)?;
    let seen = account.look().await?;
    Ok(AccountView {
        stage: seen["stage"].as_str().unwrap_or("other").to_string(),
        check: seen["check"] == true,
        kept: account.vault.get(&account.key)?.map(|record| record.step),
    })
}

pub async fn register(app: &AppHandle, request: RegisterRequest) -> Result<Outcome, String> {
    let state = app.state::<SiteAccountState>();
    let _turn = state.0.try_lock().map_err(|_| "account_busy")?;
    if !is_plain(&request.email, EMAIL_MAX) || !request.email.contains('@') {
        return Err("account_email_invalid".to_string());
    }
    let account = account(app, &request.platform, &request.company)?;
    let result = account.register(&request.email).await;
    report(app, "account-register", account.site.platform, &result);
    result
}

pub async fn sign_in(app: &AppHandle, request: AccountRequest) -> Result<Outcome, String> {
    let state = app.state::<SiteAccountState>();
    let _turn = state.0.try_lock().map_err(|_| "account_busy")?;
    let account = account(app, &request.platform, &request.company)?;
    let result = account.sign_in().await;
    report(app, "account-sign-in", account.site.platform, &result);
    result
}

/// Signed out counts as changed too.
#[cfg(any(target_os = "macos", test))]
fn same_candidate(bound: Result<String, String>, candidate: &str) -> Result<(), String> {
    match bound {
        Ok(key) if key == candidate => Ok(()),
        _ => Err("account_changed".to_string()),
    }
}

/// Shows the kept password in a sheet of the app; the page learns only that it was shown.
#[cfg(target_os = "macos")]
pub async fn show(app: &AppHandle, request: AccountRequest) -> Result<(), String> {
    let state = app.state::<SiteAccountState>();
    let _turn = state.0.try_lock().map_err(|_| "account_busy")?;
    let site = site_of(&request.platform)?;
    let candidate = bound_account_key(app)?;
    let company = request.company.trim().to_string();
    // Another candidate may sign in while the system question is open.
    let still_same = {
        let app = app.clone();
        let candidate = candidate.clone();
        move || same_candidate(bound_account_key(&app), &candidate)
    };
    let read = {
        let still_same = still_same.clone();
        let company = company.clone();
        move || {
            still_same()?;
            let record = kept_record(&SystemVault, site, &candidate, &company)?;
            Ok((record.email, record.password))
        }
    };
    let shown = crate::site_password_show::show(app, company, read)
        .await
        .and_then(|()| still_same())
        .inspect_err(|code| {
            if code == "account_changed" {
                crate::site_password_show::close_open(app);
            }
        });
    note(
        app,
        "account-show",
        shown.as_ref().err().map_or("shown", String::as_str),
    );
    shown
}

#[cfg(not(target_os = "macos"))]
pub async fn show(_: &AppHandle, _: AccountRequest) -> Result<(), String> {
    Err("vault_unavailable".to_string())
}

/// Forgets the passwords for one employer; the account on the site stays.
pub async fn forget(app: &AppHandle, request: AccountRequest) -> Result<(), String> {
    let state = app.state::<SiteAccountState>();
    let _turn = state.0.try_lock().map_err(|_| "account_busy")?;
    let candidate = bound_account_key(app)?;
    for host in site_of(&request.platform)?.hosts {
        SystemVault.remove(&Key {
            candidate: candidate.clone(),
            host: (*host).to_string(),
            company: request.company.trim().to_string(),
        })?;
    }
    Ok(())
}

#[cfg(test)]
#[path = "site_account_tests.rs"]
mod tests;
