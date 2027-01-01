//! B1013: asks our server for the key of the password file. The request goes
//! from the app itself with its own session and never through a page.

use crate::session_token_store::read_token;
use crate::site_vault_file::{Grant, KeyAnswer, KeyServer, Purpose, SecretKey, KEY_LEN};
use base64::{engine::general_purpose::URL_SAFE_NO_PAD, Engine};
use serde::Deserialize;
use std::path::Path;
use std::time::Duration;
use zeroize::Zeroizing;

const ADDRESS: &str = "https://openqareer.com/api/v1/desktop/site-vault";
const WAIT: Duration = Duration::from_secs(10);
const KEY_MISSING: &str = "vault_key_missing";

pub struct OurServer {
    token: String,
    account: String,
}

#[derive(Deserialize)]
struct Answer {
    data: Option<AnswerKey>,
    error: Option<AnswerError>,
}

#[derive(Deserialize)]
struct AnswerKey {
    key: String,
    email: Option<String>,
}

#[derive(Deserialize)]
struct AnswerError {
    code: String,
}

impl OurServer {
    /// The server refuses when the token already belongs to someone else.
    pub fn new(data: &Path, account: &str) -> Result<Self, String> {
        let token = read_token(data).ok_or("account_not_bound")?;
        Ok(Self {
            token,
            account: account.to_string(),
        })
    }

    fn body(&self, vault: &str, purpose: Purpose) -> serde_json::Value {
        let mut body = serde_json::json!({ "account": self.account, "vaultId": vault });
        // A new vault is for a new account anyway: the server checks it the same way.
        if purpose == Purpose::Register {
            body["purpose"] = serde_json::json!("register");
        }
        body
    }

    async fn ask(&self, what: &str, vault: &str, purpose: Purpose) -> Result<KeyAnswer, String> {
        let client = reqwest::Client::builder()
            .timeout(WAIT)
            .https_only(true)
            .redirect(reqwest::redirect::Policy::none())
            .build()
            .map_err(|_| "vault_server_unavailable")?;
        let response = client
            .post(format!("{ADDRESS}/{what}"))
            .bearer_auth(&self.token)
            .header("User-Agent", "OpenQareerDesktop/1.0.0 (macOS; Tauri)")
            .json(&self.body(vault, purpose))
            .send()
            .await
            .map_err(|_| "vault_server_unavailable")?;
        let status = response.status().as_u16();
        let body = Zeroizing::new(
            response
                .bytes()
                .await
                .map_err(|_| "vault_server_unavailable")?
                .to_vec(),
        );
        read_answer(status, &body)
    }
}

/// The code and the status together: a server without this route answers 404 too.
fn read_answer(status: u16, body: &[u8]) -> Result<KeyAnswer, String> {
    let answer: Option<Answer> = serde_json::from_slice(body).ok();
    let (data, error) = answer.map_or((None, None), |answer| (answer.data, answer.error));
    if status == 404 && error.is_some_and(|error| error.code == KEY_MISSING) {
        return Ok(KeyAnswer::Missing);
    }
    let AnswerKey { key, email } = data
        .filter(|_| status == 200)
        .ok_or_else(|| format!("vault_server_{status}"))?;
    let text = Zeroizing::new(key);
    let bytes = URL_SAFE_NO_PAD
        .decode(text.as_bytes())
        .map(Zeroizing::new)
        .map_err(|_| "vault_key_invalid")?;
    let key = <[u8; KEY_LEN]>::try_from(bytes.as_slice()).map_err(|_| "vault_key_invalid")?;
    let key = SecretKey::new(key);
    Ok(KeyAnswer::Key(Grant { key, email }))
}

impl KeyServer for OurServer {
    async fn create(&self, vault: &str) -> Result<Grant, String> {
        match self.ask("create", vault, Purpose::Register).await? {
            KeyAnswer::Key(grant) => Ok(grant),
            KeyAnswer::Missing => Err("vault_server_404".to_string()),
        }
    }

    async fn open(&self, vault: &str, purpose: Purpose) -> Result<KeyAnswer, String> {
        self.ask("open", vault, purpose).await
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn told(status: u16, body: &str) -> String {
        match read_answer(status, body.as_bytes()) {
            Ok(KeyAnswer::Key(grant)) => format!("key {}", grant.key[0]),
            Ok(KeyAnswer::Missing) => "missing".to_string(),
            Err(code) => code,
        }
    }

    #[test]
    fn only_a_plain_no_such_key_is_missing() {
        let missing = r#"{"error":{"code":"vault_key_missing"}}"#;
        assert_eq!(told(404, missing), "missing");
        assert_eq!(told(500, missing), "vault_server_500");
        assert_eq!(told(404, "<html>"), "vault_server_404");
        assert_eq!(
            told(404, r#"{"error":{"code":"not_found"}}"#),
            "vault_server_404"
        );
        assert_eq!(
            told(401, r#"{"error":{"code":"unauthorized"}}"#),
            "vault_server_401"
        );
        assert_eq!(
            told(409, r#"{"error":{"code":"vault_other_account"}}"#),
            "vault_server_409"
        );
    }

    #[test]
    fn the_server_hears_whose_file_it_is_and_what_for() {
        let server = OurServer {
            token: "secret".to_string(),
            account: "a1".to_string(),
        };
        let told = |purpose| server.body("v1", purpose).to_string();
        assert_eq!(told(Purpose::Use), r#"{"account":"a1","vaultId":"v1"}"#);
        assert_eq!(
            told(Purpose::Register),
            r#"{"account":"a1","purpose":"register","vaultId":"v1"}"#
        );
    }

    #[test]
    fn a_key_is_exactly_32_bytes() {
        let body = |key: &str| format!(r#"{{"data":{{"key":"{key}"}},"meta":{{}}}}"#);
        assert_eq!(
            told(200, &body(&URL_SAFE_NO_PAD.encode([7_u8; KEY_LEN]))),
            "key 7"
        );
        assert_eq!(told(200, &body("c2hvcnQ")), "vault_key_invalid");
        assert_eq!(told(200, "{}"), "vault_server_200");
    }
}
