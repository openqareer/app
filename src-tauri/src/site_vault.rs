//! B1013: what is kept about an account on an employer site, and where from.
//! Passwords stay on this Mac: not on the server, not in the cabinet page.

use serde::{Deserialize, Serialize};
use std::fmt;
use std::sync::{Arc, Mutex, MutexGuard, PoisonError};

/// One account: the candidate, the exact host that asks for the password and
/// the employer. Vendors share one host between many employers.
#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord)]
pub struct Key {
    pub candidate: String,
    pub host: String,
    pub company: String,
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
    /// Fails once the candidate has signed out or changed.
    fn alive(&self) -> Result<(), String>;
}

/// Turned by a sign-out and by a change of candidate: work begun before that
/// writes nothing more, even when it was waiting for the server or the page.
#[derive(Clone, Default)]
pub struct Gate(Arc<Mutex<u64>>);

/// Taken before the work asks who the candidate is.
#[derive(Clone)]
pub struct Pass {
    gate: Gate,
    turn: u64,
}

impl Gate {
    fn turn(&self) -> MutexGuard<'_, u64> {
        self.0.lock().unwrap_or_else(PoisonError::into_inner)
    }

    pub fn pass(&self) -> Pass {
        let turn = *self.turn();
        Pass {
            gate: self.clone(),
            turn,
        }
    }

    /// `work` runs while nobody writes; every earlier pass is void after it.
    pub fn shut<T>(&self, work: impl FnOnce() -> T) -> T {
        let mut turn = self.turn();
        *turn += 1;
        work()
    }
}

impl Pass {
    /// The gate cannot shut in the middle of `work`.
    pub fn during<T>(&self, work: impl FnOnce() -> Result<T, String>) -> Result<T, String> {
        let turn = self.gate.turn();
        if *turn != self.turn {
            return Err("vault_gone".to_string());
        }
        work()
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

        fn alive(&self) -> Result<(), String> {
            Ok(())
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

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
