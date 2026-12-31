use super::*;
use crate::site_vault::{Gate, Step};
use serde_json::json;
use std::collections::HashMap;
use std::sync::Mutex;

const WHO: &str = "0123456789abcdef0123456789abcdef";

/// Keys by the number of the vault; `trouble` is what every request ends with.
#[derive(Default)]
struct FakeServer {
    gate: Gate,
    /// The candidate signs out while the server is answering.
    signs_out: Mutex<bool>,
    asked: Mutex<Vec<Purpose>>,
    keys: Mutex<HashMap<String, u8>>,
    trouble: Mutex<Option<&'static str>>,
}

impl FakeServer {
    fn grant(&self, key: u8) -> Grant {
        if *self.signs_out.lock().unwrap() {
            self.gate.shut(|| ());
        }
        Grant {
            key: SecretKey::new([key; KEY_LEN]),
            email: Some("maria@openqareer.com".to_string()),
        }
    }

    fn check(&self) -> Result<(), String> {
        self.trouble
            .lock()
            .unwrap()
            .map_or(Ok(()), |code| Err(code.to_string()))
    }
}

impl KeyServer for FakeServer {
    async fn create(&self, vault: &str) -> Result<Grant, String> {
        self.check()?;
        let mut keys = self.keys.lock().unwrap();
        let next = u8::try_from(keys.len()).unwrap() + 1;
        assert!(
            keys.insert(vault.to_string(), next).is_none(),
            "an old number asked for a new key"
        );
        Ok(self.grant(next))
    }

    async fn open(&self, vault: &str, purpose: Purpose) -> Result<KeyAnswer, String> {
        self.check()?;
        self.asked.lock().unwrap().push(purpose);
        let key = self.keys.lock().unwrap().get(vault).copied();
        Ok(key.map_or(KeyAnswer::Missing, |key| KeyAnswer::Key(self.grant(key))))
    }
}

struct Folder(PathBuf);

impl Folder {
    fn new() -> Self {
        Self(std::env::temp_dir().join(format!("oq-vault-{}", uuid::Uuid::new_v4())))
    }

    fn file(&self) -> PathBuf {
        file_of(&self.0, WHO)
    }
}

impl Drop for Folder {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

async fn opened(folder: &Folder, server: &FakeServer) -> Result<Option<FileVault>, String> {
    open(&folder.0, WHO, server, &server.gate.pass()).await
}

async fn registering(folder: &Folder, server: &FakeServer) -> Result<FileVault, String> {
    let (vault, email) = open_to_register(&folder.0, WHO, server, &server.gate.pass()).await?;
    assert_eq!(email, "maria@openqareer.com");
    Ok(vault)
}

fn key(company: &str) -> Key {
    Key {
        candidate: WHO.to_string(),
        host: "signin.example".to_string(),
        company: company.to_string(),
    }
}

fn record(password: &str) -> Record {
    Record {
        email: "maria@openqareer.com".to_string(),
        password: password.to_string(),
        step: Step::Active,
    }
}

async fn filled(folder: &Folder, server: &FakeServer) -> FileVault {
    let vault = registering(folder, server).await.unwrap();
    vault.put(&key("Nordwind"), &record("Secret-1")).unwrap();
    vault
}

#[tokio::test]
async fn passwords_survive_a_restart_and_the_file_names_nothing() {
    let (folder, server) = (Folder::new(), FakeServer::default());
    filled(&folder, &server).await;
    let again = registering(&folder, &server).await.unwrap();
    again.put(&key("Südwind"), &record("Secret-2")).unwrap();
    assert!(again.get(&key("Nordwind")).unwrap() == Some(record("Secret-1")));
    again.remove(&key("Nordwind")).unwrap();
    assert!(again.get(&key("Nordwind")).unwrap().is_none());
    assert!(again.get(&key("Südwind")).unwrap() == Some(record("Secret-2")));
    assert_eq!(server.keys.lock().unwrap().len(), 1);
    let raw = fs::read_to_string(folder.file()).unwrap();
    for word in ["Secret", "maria", "signin", "wind", WHO] {
        assert!(!raw.contains(word), "{word}");
    }
}

#[tokio::test]
async fn every_write_has_a_nonce_of_its_own() {
    let (folder, server) = (Folder::new(), FakeServer::default());
    let vault = filled(&folder, &server).await;
    let nonce = || {
        let sealed = read_envelope(&folder.file()).unwrap().unwrap().sealed;
        STANDARD.decode(sealed).unwrap()[..NONCE_LEN].to_vec()
    };
    let first = nonce();
    vault.put(&key("Nordwind"), &record("Secret-1")).unwrap();
    assert_ne!(first, nonce());
}

#[tokio::test]
async fn trouble_with_the_server_leaves_the_file_alone() {
    let (folder, server) = (Folder::new(), FakeServer::default());
    filled(&folder, &server).await;
    let before = fs::read(folder.file()).unwrap();
    for code in [
        "vault_server_unavailable",
        "vault_server_401",
        "vault_server_503",
    ] {
        *server.trouble.lock().unwrap() = Some(code);
        assert_eq!(registering(&folder, &server).await.err().unwrap(), code);
    }
    assert_eq!(fs::read(folder.file()).unwrap(), before);
    assert!(!aside_of(&folder.file()).exists());
}

#[tokio::test]
async fn an_erased_key_puts_the_file_aside_and_starts_a_new_vault() {
    let (folder, server) = (Folder::new(), FakeServer::default());
    let old = filled(&folder, &server).await;
    let kept = fs::read(folder.file()).unwrap();
    server.keys.lock().unwrap().remove(&old.vault);
    assert!(opened(&folder, &server).await.unwrap().is_none());
    assert_eq!(fs::read(aside_of(&folder.file())).unwrap(), kept);
    let new = registering(&folder, &server).await.unwrap();
    assert_ne!(new.vault, old.vault);
    assert!(new.get(&key("Nordwind")).unwrap().is_none());
    // Only the last one is kept.
    server.keys.lock().unwrap().remove(&new.vault);
    assert!(opened(&folder, &server).await.unwrap().is_none());
    assert_ne!(fs::read(aside_of(&folder.file())).unwrap(), kept);
}

#[tokio::test]
async fn signing_out_leaves_nothing_and_an_open_form_does_not_bring_it_back() {
    let (folder, server) = (Folder::new(), FakeServer::default());
    let vault = filled(&folder, &server).await;
    fs::write(aside_of(&folder.file()), "old").unwrap();
    erase(&folder.0, WHO).unwrap();
    erase(&folder.0, WHO).unwrap();
    assert_eq!(
        vault
            .put(&key("Nordwind"), &record("Secret-1"))
            .unwrap_err(),
        "vault_gone"
    );
    assert_eq!(fs::read_dir(folder.0.join(FOLDER)).unwrap().count(), 0);
}

#[tokio::test]
async fn a_sign_out_during_the_answer_of_the_server_leaves_no_file() {
    let (folder, server) = (Folder::new(), FakeServer::default());
    *server.signs_out.lock().unwrap() = true;
    let refused = registering(&folder, &server).await.err().unwrap();
    assert_eq!(refused, "vault_gone");
    assert!(!folder.file().exists());
}

#[tokio::test]
async fn another_candidate_stops_work_begun_for_the_previous_one() {
    let (folder, server) = (Folder::new(), FakeServer::default());
    let vault = filled(&folder, &server).await;
    let before = fs::read(folder.file()).unwrap();
    assert!(vault.alive().is_ok());
    server.gate.shut(|| ());
    assert_eq!(vault.alive().unwrap_err(), "vault_gone");
    let late = vault.put(&key("Nordwind"), &record("Secret-2"));
    assert_eq!(late.unwrap_err(), "vault_gone");
    assert_eq!(fs::read(folder.file()).unwrap(), before);
}

#[tokio::test]
async fn the_server_is_told_that_a_new_account_is_coming() {
    let (folder, server) = (Folder::new(), FakeServer::default());
    filled(&folder, &server).await;
    registering(&folder, &server).await.unwrap();
    opened(&folder, &server).await.unwrap();
    assert_eq!(
        *server.asked.lock().unwrap(),
        [Purpose::Register, Purpose::Use]
    );
}

#[tokio::test]
async fn a_damaged_or_borrowed_file_goes_aside() {
    let (folder, server) = (Folder::new(), FakeServer::default());
    let vault = filled(&folder, &server).await;
    let good = fs::read(folder.file()).unwrap();
    let other = "f".repeat(32);
    let borrowed = file_of(&folder.0, &other);
    fs::copy(folder.file(), &borrowed).unwrap();
    let pass = server.gate.pass();
    assert!(open(&folder.0, &other, &server, &pass)
        .await
        .unwrap()
        .is_none());
    assert_eq!(fs::read(aside_of(&borrowed)).unwrap(), good);

    let mut envelope = read_envelope(&folder.file()).unwrap().unwrap();
    let mut raw = STANDARD.decode(&envelope.sealed).unwrap();
    raw[NONCE_LEN + 1] ^= 1;
    envelope.sealed = STANDARD.encode(raw);
    let changed = serde_json::to_vec(&envelope).unwrap();
    for bad in [changed, b"{".to_vec()] {
        fs::write(folder.file(), &bad).unwrap();
        assert!(opened(&folder, &server).await.unwrap().is_none());
        assert_eq!(fs::read(aside_of(&folder.file())).unwrap(), bad);
        assert!(!folder.file().exists());
    }
    let stranger = Key {
        candidate: other,
        ..key("Nordwind")
    };
    assert_eq!(
        vault.put(&stranger, &record("x")).unwrap_err(),
        "vault_other_candidate"
    );
}

#[tokio::test]
async fn a_file_of_a_newer_app_stays_in_its_place() {
    let (folder, server) = (Folder::new(), FakeServer::default());
    filled(&folder, &server).await;
    let newer = json!({ "version": VERSION + 1, "vault": "v", "sealed": "", "more": 1 });
    fs::write(folder.file(), newer.to_string()).unwrap();
    assert_eq!(
        opened(&folder, &server).await.err().unwrap(),
        "vault_version_unknown"
    );
    assert!(folder.file().exists());
}

#[cfg(unix)]
#[tokio::test]
async fn a_link_left_for_the_temporary_file_is_not_followed() {
    let (folder, server) = (Folder::new(), FakeServer::default());
    let vault = filled(&folder, &server).await;
    let target = folder.0.join("elsewhere");
    fs::write(&target, "untouched").unwrap();
    std::os::unix::fs::symlink(&target, folder.file().with_extension("tmp")).unwrap();
    vault.put(&key("Nordwind"), &record("Secret-2")).unwrap();
    assert_eq!(fs::read_to_string(&target).unwrap(), "untouched");
}

#[cfg(unix)]
#[tokio::test]
async fn only_the_user_reads_the_file() {
    use std::os::unix::fs::PermissionsExt;
    let (folder, server) = (Folder::new(), FakeServer::default());
    filled(&folder, &server).await;
    let mode = |path: &Path| fs::metadata(path).unwrap().permissions().mode() & 0o777;
    assert_eq!(mode(&folder.file()), 0o600);
    assert_eq!(mode(&folder.0.join(FOLDER)), 0o700);
}
