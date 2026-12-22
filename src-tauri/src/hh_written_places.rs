//! The place texts this app wrote into each hh.ru resume, kept on this computer
//! only: the next vacancy may replace one of them, never a text of the
//! candidate's own. A lost or unreadable file means nothing is replaced.

use std::collections::BTreeMap;
use std::fs;
use std::path::Path;
use tauri::{AppHandle, Manager};

const FILE: &str = "hh-written-places.json";
/// Texts remembered per resume; the latest ones are kept.
const KEPT: usize = 20;

type Written = BTreeMap<String, Vec<String>>;

/// As the page scripts compare a description: one space for any run, lower case.
fn normalized(text: &str) -> String {
    text.split_whitespace()
        .collect::<Vec<_>>()
        .join(" ")
        .to_lowercase()
}

fn load(path: &Path) -> Written {
    fs::read(path)
        .ok()
        .and_then(|raw| serde_json::from_slice(&raw).ok())
        .unwrap_or_default()
}

fn contains(path: &Path, resume_id: &str, text: &str) -> bool {
    let text = normalized(text);
    load(path)
        .get(resume_id)
        .is_some_and(|texts| texts.contains(&text))
}

fn add(path: &Path, resume_id: &str, text: &str) -> std::io::Result<()> {
    let text = normalized(text);
    let mut all = load(path);
    let mut texts = all.remove(resume_id).unwrap_or_default();
    texts.retain(|known| *known != text);
    texts.push(text);
    let from = texts.len().saturating_sub(KEPT);
    all.insert(resume_id.to_string(), texts.split_off(from));
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir)?;
    }
    fs::write(path, serde_json::to_vec(&all)?)
}

pub fn wrote(app: &AppHandle, resume_id: &str, text: &str) -> bool {
    app.path()
        .app_data_dir()
        .is_ok_and(|dir| contains(&dir.join(FILE), resume_id, text))
}

/// A failed write is only logged: the next run then refuses to replace the text.
pub fn record(app: &AppHandle, resume_id: &str, text: &str) {
    let saved = app
        .path()
        .app_data_dir()
        .ok()
        .map(|dir| add(&dir.join(FILE), resume_id, text));
    if !matches!(saved, Some(Ok(()))) {
        let _ = crate::connector_session::append_connector_diagnostic(
            app,
            "hh-exp",
            "record",
            Some("failed"),
        );
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn knows_only_what_it_wrote_into_that_resume() {
        let dir = std::env::temp_dir().join(format!("oq-written-{}", std::process::id()));
        let path = dir.join(FILE);
        let _ = fs::remove_file(&path);
        assert!(!contains(&path, "abc", "Текст"));
        add(&path, "abc", "Вырастил  выручку\nна 40 %").unwrap();
        assert!(contains(&path, "abc", "вырастил выручку на 40 %"));
        assert!(!contains(&path, "abc", "Свой текст кандидата"));
        assert!(!contains(&path, "def", "вырастил выручку на 40 %"));
        fs::write(&path, b"not json").unwrap();
        assert!(!contains(&path, "abc", "вырастил выручку на 40 %"));
        fs::remove_dir_all(&dir).unwrap();
    }
}
