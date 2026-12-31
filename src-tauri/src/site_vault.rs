//! B1013: passwords for employer sites live in the macOS keychain and nowhere
//! else: not in a file, not on the server, not in the cabinet page.

use serde::{Deserialize, Serialize};
use std::fmt;

#[cfg(target_os = "macos")]
const SERVICE: &str = "com.openqareer.desktop.site-account";

/// One account: the candidate, the exact host that asks for the password and
/// the employer. Vendors share one host between many employers.
#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord)]
pub struct Key {
    pub candidate: String,
    pub host: String,
    pub company: String,
}

impl Key {
    /// A JSON list: no company name can be spelled to read as another key.
    fn name(&self) -> String {
        serde_json::json!([self.candidate, self.host, self.company]).to_string()
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "snake_case")]
pub enum Step {
    /// The password is kept, the site has not been told yet.
    Saved,
    /// The button that creates the account was pressed: never press it again.
    Pressed,
    /// The site let the candidate in.
    Active,
    /// The site refused the password once: only a reset helps, not another try.
    Refused,
}

#[derive(Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Record {
    pub email: String,
    pub password: String,
    pub step: Step,
}

/// The password never reaches a log, a panic message or a test failure.
impl fmt::Debug for Record {
    fn fmt(&self, out: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(out, "Record({:?})", self.step)
    }
}

pub trait Vault: Send + Sync {
    fn get(&self, key: &Key) -> Result<Option<Record>, String>;
    fn put(&self, key: &Key, record: &Record) -> Result<(), String>;
    fn remove(&self, key: &Key) -> Result<(), String>;
}

pub struct SystemVault;

#[cfg(target_os = "macos")]
impl Vault for SystemVault {
    fn get(&self, key: &Key) -> Result<Option<Record>, String> {
        match security_framework::passwords::get_generic_password(SERVICE, &key.name()) {
            Ok(raw) => serde_json::from_slice(&raw)
                .map(Some)
                .map_err(|_| "vault_record_invalid".to_string()),
            Err(error) if is_missing(&error) => Ok(None),
            Err(error) => Err(unavailable(&error)),
        }
    }

    fn put(&self, key: &Key, record: &Record) -> Result<(), String> {
        let raw = serde_json::to_vec(record).map_err(|_| "vault_record_invalid")?;
        security_framework::passwords::set_generic_password(SERVICE, &key.name(), &raw)
            .map_err(|error| unavailable(&error))
    }

    fn remove(&self, key: &Key) -> Result<(), String> {
        match security_framework::passwords::delete_generic_password(SERVICE, &key.name()) {
            Err(error) if !is_missing(&error) => Err(unavailable(&error)),
            _ => Ok(()),
        }
    }
}

#[cfg(target_os = "macos")]
fn is_missing(error: &security_framework::base::Error) -> bool {
    const ITEM_NOT_FOUND: i32 = -25_300;
    error.code() == ITEM_NOT_FOUND
}

/// The code tells a locked keychain from a refused access; it names nothing.
#[cfg(target_os = "macos")]
fn unavailable(error: &security_framework::base::Error) -> String {
    format!("vault_unavailable_{}", error.code().unsigned_abs())
}

/// Accounts are created on the Mac only: nowhere else is there a place to keep them.
#[cfg(not(target_os = "macos"))]
impl Vault for SystemVault {
    fn get(&self, _: &Key) -> Result<Option<Record>, String> {
        Ok(None)
    }

    fn put(&self, _: &Key, _: &Record) -> Result<(), String> {
        Err("vault_unavailable".to_string())
    }

    fn remove(&self, _: &Key) -> Result<(), String> {
        Ok(())
    }
}

#[cfg(test)]
pub mod memory {
    use super::*;
    use std::collections::BTreeMap;
    use std::sync::Mutex;

    #[derive(Default)]
    pub struct MemoryVault(pub Mutex<BTreeMap<Key, Record>>);

    impl Vault for MemoryVault {
        fn get(&self, key: &Key) -> Result<Option<Record>, String> {
            Ok(self.0.lock().unwrap().get(key).cloned())
        }

        fn put(&self, key: &Key, record: &Record) -> Result<(), String> {
            self.0.lock().unwrap().insert(key.clone(), record.clone());
            Ok(())
        }

        fn remove(&self, key: &Key) -> Result<(), String> {
            self.0.lock().unwrap().remove(key);
            Ok(())
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn key(host: &str, company: &str) -> Key {
        Key {
            candidate: "c1".to_string(),
            host: host.to_string(),
            company: company.to_string(),
        }
    }

    #[test]
    fn two_accounts_never_share_a_name() {
        assert_ne!(
            key("a.example", "b\",\"c").name(),
            key("a.example\",\"b", "c").name()
        );
        assert_ne!(key("a.example", "B").name(), key("a.example", "C").name());
    }

    #[test]
    fn a_record_does_not_print_its_password() {
        let record = Record {
            email: "maria@openqareer.com".to_string(),
            password: "Secret-1".to_string(),
            step: Step::Saved,
        };
        assert_eq!(format!("{record:?}"), "Record(Saved)");
    }
}
