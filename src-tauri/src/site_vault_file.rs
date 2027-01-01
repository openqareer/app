//! B1013: passwords for employer sites in one encrypted file per candidate.
//! The key of the file lives on our server and is asked for on every use, so a
//! copied file opens nothing, and signing out makes the passwords unreadable.
//! The macOS keychain does not fit before a Developer ID: its rule for a locally
//! signed app names one build, and every update would lose the passwords.

use crate::site_vault::{Key, Pass, Record, Vault};
use base64::{engine::general_purpose::STANDARD, Engine};
use ring::aead::{Aad, LessSafeKey, Nonce, UnboundKey, AES_256_GCM, NONCE_LEN};
use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;
use std::fs;
use std::future::Future;
use std::io::{ErrorKind, Write};
use std::path::{Path, PathBuf};
use zeroize::Zeroizing;

const FOLDER: &str = "site-vaults";
const VERSION: u8 = 1;
pub const KEY_LEN: usize = 32;
pub type SecretKey = Zeroizing<[u8; KEY_LEN]>;

/// The mailbox is there only when a new account is about to be created: the
/// server names it, so the cabinet page cannot put another one in.
pub struct Grant {
    pub key: SecretKey,
    pub email: Option<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Purpose {
    /// The server checks the consent and the pause again before each new account.
    Register,
    Use,
}

/// What the server said about the key of a vault.
pub enum KeyAnswer {
    Key(Grant),
    /// The key was erased: a sign-out on this Mac or from another device.
    Missing,
}

/// Creating and opening are apart: an old vault never gets a new key.
pub trait KeyServer {
    fn create(&self, vault: &str) -> impl Future<Output = Result<Grant, String>> + Send;
    /// Any trouble (no network, a refused session, a server error) is an `Err`:
    /// only a plain "no such key" may put the file aside.
    fn open(
        &self,
        vault: &str,
        purpose: Purpose,
    ) -> impl Future<Output = Result<KeyAnswer, String>> + Send;
}

/// Only the number of the vault is readable; hosts and employers are inside.
#[derive(Serialize, Deserialize)]
#[serde(deny_unknown_fields)]
struct Envelope {
    version: u8,
    vault: String,
    sealed: String,
}

#[derive(Serialize, Deserialize)]
struct Entry {
    host: String,
    company: String,
    record: Record,
}

type Entries = BTreeMap<Key, Record>;

pub struct FileVault {
    path: PathBuf,
    candidate: String,
    vault: String,
    key: LessSafeKey,
    pass: Pass,
}

fn file_of(data: &Path, candidate: &str) -> PathBuf {
    data.join(FOLDER).join(format!("{candidate}.json"))
}

fn aside_of(path: &Path) -> PathBuf {
    path.with_extension("old")
}

fn read_envelope(path: &Path) -> Result<Option<Envelope>, String> {
    let raw = match fs::read(path) {
        Ok(raw) => raw,
        Err(error) if error.kind() == ErrorKind::NotFound => return Ok(None),
        Err(_) => return Err("vault_unreadable".to_string()),
    };
    let file: serde_json::Value = serde_json::from_slice(&raw).map_err(|_| "vault_damaged")?;
    // Before the fields: a file of a newer app may have others, and it is not damaged.
    if file["version"]
        .as_u64()
        .is_some_and(|version| version != u64::from(VERSION))
    {
        return Err("vault_version_unknown".to_string());
    }
    let envelope = serde_json::from_value(file).map_err(|_| "vault_damaged")?;
    Ok(Some(envelope))
}

/// Through a temporary file, so a crash leaves the old vault or the new one.
fn write_private(path: &Path, bytes: &[u8]) -> std::io::Result<()> {
    let folder = path.parent().ok_or(ErrorKind::InvalidInput)?;
    let temporary = path.with_extension("tmp");
    let mut options = fs::OpenOptions::new();
    // A leftover of a crash goes first: a link in its place is not followed.
    if let Err(error) = fs::remove_file(&temporary) {
        if error.kind() != ErrorKind::NotFound {
            return Err(error);
        }
    }
    options.write(true).create_new(true);
    #[cfg(unix)]
    {
        use std::os::unix::fs::OpenOptionsExt;
        options.mode(0o600);
    }
    let mut file = options.open(&temporary)?;
    file.write_all(bytes)?;
    file.sync_all()?;
    drop(file);
    fs::rename(&temporary, path)?;
    #[cfg(unix)]
    fs::File::open(folder)?.sync_all()?;
    #[cfg(not(unix))]
    let _ = folder;
    Ok(())
}

fn make_folder(folder: &Path) -> std::io::Result<()> {
    fs::create_dir_all(folder)?;
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        fs::set_permissions(folder, fs::Permissions::from_mode(0o700))?;
    }
    keep_out_of_backups(folder);
    Ok(())
}

/// Time Machine would keep files that a sign-out has erased. Without the mark
/// such a copy still opens nothing: its key is gone from the server.
#[cfg(target_os = "macos")]
fn keep_out_of_backups(folder: &Path) {
    use objc2_foundation::{NSNumber, NSString, NSURLIsExcludedFromBackupKey, NSURL};
    let url = NSURL::fileURLWithPath(&NSString::from_str(&folder.to_string_lossy()));
    // SAFETY: a constant of Foundation and the boolean number it asks for.
    let _ = unsafe {
        url.setResourceValue_forKey_error(
            Some(&NSNumber::new_bool(true)),
            NSURLIsExcludedFromBackupKey,
        )
    };
}

#[cfg(not(target_os = "macos"))]
fn keep_out_of_backups(_: &Path) {}

fn remove(path: &Path) -> Result<(), String> {
    match fs::remove_file(path) {
        Err(error) if error.kind() != ErrorKind::NotFound => Err("vault_not_removed".to_string()),
        _ => Ok(()),
    }
}

/// The candidate pressed "sign out" on this Mac: nothing of theirs stays here.
pub fn erase(data: &Path, candidate: &str) -> Result<(), String> {
    let path = file_of(data, candidate);
    let removed = [
        remove(&path),
        remove(&aside_of(&path)),
        remove(&path.with_extension("tmp")),
    ];
    removed.into_iter().collect()
}

/// The last one only: a file that cannot be opened is of no use, but it is not
/// ours to drop unseen.
fn set_aside(path: &Path, pass: &Pass) -> Result<(), String> {
    pass.during(|| fs::rename(path, aside_of(path)).map_err(|_| "vault_not_set_aside".to_string()))
}

async fn open_for(
    data: &Path,
    candidate: &str,
    server: &impl KeyServer,
    pass: &Pass,
    purpose: Purpose,
) -> Result<Option<(FileVault, Option<String>)>, String> {
    let path = file_of(data, candidate);
    let envelope = match read_envelope(&path) {
        Ok(Some(envelope)) => envelope,
        Ok(None) => return Ok(None),
        Err(code) if code == "vault_damaged" => return set_aside(&path, pass).map(|()| None),
        Err(code) => return Err(code),
    };
    let KeyAnswer::Key(grant) = server.open(&envelope.vault, purpose).await? else {
        return set_aside(&path, pass).map(|()| None);
    };
    let vault = FileVault::new(path, candidate, envelope.vault, &grant.key, pass)?;
    match pass.during(|| vault.read()) {
        Ok(_) => Ok(Some((vault, grant.email))),
        // The key is right, so no later answer of the server will open it either.
        Err(code) if code == "vault_damaged" => set_aside(&vault.path, pass).map(|()| None),
        Err(code) => Err(code),
    }
}

/// `None`: this Mac keeps no passwords that can be opened.
pub async fn open(
    data: &Path,
    candidate: &str,
    server: &impl KeyServer,
    pass: &Pass,
) -> Result<Option<FileVault>, String> {
    let opened = open_for(data, candidate, server, pass, Purpose::Use).await?;
    Ok(opened.map(|(vault, _)| vault))
}

/// For a new account only: the vault and the mailbox the account is made for.
pub async fn open_to_register(
    data: &Path,
    candidate: &str,
    server: &impl KeyServer,
    pass: &Pass,
) -> Result<(FileVault, String), String> {
    let (vault, email) = match open_for(data, candidate, server, pass, Purpose::Register).await? {
        Some(opened) => opened,
        None => {
            let path = file_of(data, candidate);
            let name = uuid::Uuid::new_v4().to_string();
            let grant = server.create(&name).await?;
            let vault = FileVault::new(path, candidate, name, &grant.key, pass)?;
            // Signed out while the server was answering: no new file appears.
            pass.during(|| {
                make_folder(&data.join(FOLDER)).map_err(|_| "vault_not_written")?;
                vault.write(&Entries::new())
            })?;
            (vault, grant.email)
        }
    };
    Ok((vault, email.ok_or("account_email_missing")?))
}

impl FileVault {
    fn new(
        path: PathBuf,
        candidate: &str,
        vault: String,
        key: &SecretKey,
        pass: &Pass,
    ) -> Result<Self, String> {
        let key = UnboundKey::new(&AES_256_GCM, key.as_ref()).map_err(|_| "vault_key_invalid")?;
        Ok(Self {
            path,
            candidate: candidate.to_string(),
            vault,
            key: LessSafeKey::new(key),
            pass: pass.clone(),
        })
    }

    /// A file moved to another candidate or another vault does not open.
    fn owner(&self) -> Aad<Vec<u8>> {
        let owner = serde_json::json!(["site-vault", VERSION, self.candidate, self.vault]);
        Aad::from(owner.to_string().into_bytes())
    }

    fn read(&self) -> Result<Entries, String> {
        // Signed out while a form was open: the file is not brought back.
        let envelope = read_envelope(&self.path)?
            .filter(|envelope| envelope.vault == self.vault)
            .ok_or("vault_gone")?;
        let raw = STANDARD
            .decode(envelope.sealed)
            .map_err(|_| "vault_damaged")?;
        let (nonce, sealed) = raw.split_at_checked(NONCE_LEN).ok_or("vault_damaged")?;
        let nonce = Nonce::try_assume_unique_for_key(nonce).map_err(|_| "vault_damaged")?;
        let mut sealed = Zeroizing::new(sealed.to_vec());
        let plain = self
            .key
            .open_in_place(nonce, self.owner(), &mut sealed)
            .map_err(|_| "vault_damaged")?;
        let entries: Vec<Entry> = serde_json::from_slice(plain).map_err(|_| "vault_damaged")?;
        Ok(entries
            .into_iter()
            .map(|entry| (self.key_of(entry.host, entry.company), entry.record))
            .collect())
    }

    fn write(&self, entries: &Entries) -> Result<(), String> {
        let entries: Vec<Entry> = entries
            .iter()
            .map(|(key, record)| Entry {
                host: key.host.clone(),
                company: key.company.clone(),
                record: record.clone(),
            })
            .collect();
        let mut sealed =
            Zeroizing::new(serde_json::to_vec(&entries).map_err(|_| "vault_record_invalid")?);
        let mut nonce = [0_u8; NONCE_LEN];
        getrandom::fill(&mut nonce).map_err(|_| "random_unavailable")?;
        let tag = self
            .key
            .seal_in_place_separate_tag(
                Nonce::assume_unique_for_key(nonce),
                self.owner(),
                &mut sealed,
            )
            .map_err(|_| "vault_not_written")?;
        let envelope = Envelope {
            version: VERSION,
            vault: self.vault.clone(),
            sealed: STANDARD.encode([&nonce, sealed.as_slice(), tag.as_ref()].concat()),
        };
        let raw = serde_json::to_vec(&envelope).map_err(|_| "vault_not_written")?;
        write_private(&self.path, &raw).map_err(|_| "vault_not_written".to_string())
    }

    fn key_of(&self, host: String, company: String) -> Key {
        Key {
            candidate: self.candidate.clone(),
            host,
            company,
        }
    }
}

impl Vault for FileVault {
    fn get(&self, key: &Key) -> Result<Option<Record>, String> {
        self.pass.during(|| Ok(self.read()?.remove(key)))
    }

    fn put(&self, key: &Key, record: &Record) -> Result<(), String> {
        if key.candidate != self.candidate {
            return Err("vault_other_candidate".to_string());
        }
        self.pass.during(|| {
            let mut entries = self.read()?;
            entries.insert(key.clone(), record.clone());
            self.write(&entries)
        })
    }

    fn remove(&self, key: &Key) -> Result<(), String> {
        self.pass.during(|| {
            let mut entries = self.read()?;
            match entries.remove(key) {
                Some(_) => self.write(&entries),
                None => Ok(()),
            }
        })
    }

    fn alive(&self) -> Result<(), String> {
        self.pass.during(|| Ok(()))
    }
}

#[cfg(test)]
#[path = "site_vault_file_tests.rs"]
mod tests;
