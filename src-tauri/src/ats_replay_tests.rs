//! Every board is described by its recorded form in `ats_fixtures/platforms.json`.
//! One test walks them all: read, fill the required fields, press the send button
//! with the network closed, and look at what would have left the page.

use super::script;
use crate::hh_jsdom_harness::run;
use serde_json::{json, Value};

/// Stubs that note every way out of the page, and hold the form where it is.
const CLOSED_NETWORK: &str = r#"
window.__net = [];
window.setTimeout = (f) => { queueMicrotask(f); };
window.fetch = (url) => { window.__net.push(String(url)); return new Promise(() => {}); };
window.XMLHttpRequest.prototype.open = function (m, url) { window.__net.push(String(url)); };
window.XMLHttpRequest.prototype.send = function () {};
window.navigator.sendBeacon = (url) => { window.__net.push(String(url)); return true; };
window.HTMLFormElement.prototype.submit = function () { window.__net.push('form.submit'); };
window.DataTransfer = class { constructor() { this.files = []; this.items = { add: (file) => this.files.push(file) }; } };
Object.defineProperty(window.HTMLInputElement.prototype, 'files', {
  configurable: true,
  get() { return this.__files || []; },
  set(files) { this.__files = files; },
});
document.addEventListener('click', (event) => {
  const button = event.target.closest('button, input[type="submit"]');
  if (button) window.__pressed = (button.textContent || button.value || '').replace(/\s+/g, ' ').trim();
  event.preventDefault();
}, false);
"#;

/// Counts the searches of the whole form for its fields.
const COUNT_WALKS: &str = r#"
window.__walks = 0;
const find = window.Element.prototype.querySelectorAll;
window.Element.prototype.querySelectorAll = function (selector) {
  if (selector.startsWith('input, select, textarea, button[role')) window.__walks += 1;
  return find.call(this, selector);
};
"#;

fn parsed(value: &Value, index: usize) -> Value {
    serde_json::from_str(value["results"][index].as_str().unwrap()).unwrap()
}

fn op(name: &str, argument: Value) -> String {
    script(name, &argument).unwrap()
}

/// What a candidate's answer to such a field could be; `None` needs the board's own script.
fn answer(field: &Value) -> Option<Value> {
    let option = || {
        field["options"]
            .as_array()?
            .iter()
            .filter_map(|option| option["value"].as_str())
            .find(|value| !value.is_empty())
            .map(str::to_string)
    };
    let value = match field["kind"].as_str()? {
        "text" | "textarea" => "Test answer".to_string(),
        "email" => "candidate@example.com".to_string(),
        "tel" => "+10000000000".to_string(),
        "url" => "https://example.com".to_string(),
        "number" => "3".to_string(),
        "checkbox" => "true".to_string(),
        "select" | "radio" | "checkbox_group" => option()?,
        "file" => String::new(),
        _ => return None,
    };
    let file = json!({ "name": "cv.pdf", "type": "application/pdf", "base64": "JVBERg==" });
    let mut entry = json!({ "key": field["key"], "value": value });
    if field["kind"] == "file" {
        entry["file"] = file;
    }
    Some(entry)
}

fn check_reading(board: &Value, form: &Value) {
    let name = &board["adapter"];
    let list = form["fields"].as_array().unwrap();
    assert_eq!(
        (&form["state"], &form["unkeyed"], &form["submitButtons"]),
        (&json!("ready"), &json!(0), &json!(1)),
        "{name}"
    );
    assert_eq!(form["submitLabel"], board["send"], "{name}");
    assert_eq!(form["step"], "submit", "{name}");
    assert_eq!(
        list.len(),
        board["fields"].as_u64().unwrap() as usize,
        "{name}"
    );
    let marked = list
        .iter()
        .filter(|field| field["required"] == true)
        .count();
    assert_eq!(
        marked,
        board["required"].as_u64().unwrap() as usize,
        "{name}"
    );
    for field in list {
        assert_ne!(field["label"], "", "{name} {}", field["key"]);
        let choice =
            ["radio", "checkbox_group", "select"].contains(&field["kind"].as_str().unwrap());
        assert_eq!(
            choice,
            !field["options"].as_array().unwrap().is_empty(),
            "{name}"
        );
    }
}

#[test]
fn every_described_board_is_read_filled_and_pressed_with_nothing_leaving() {
    let folder = concat!(env!("CARGO_MANIFEST_DIR"), "/src/ats_fixtures");
    let described = std::fs::read_to_string(format!("{folder}/platforms.json")).unwrap();
    let boards: Vec<Value> = serde_json::from_str(&described).unwrap();
    for board in &boards {
        let name = board["adapter"].as_str().unwrap();
        let sample = board["sample"].as_str().unwrap();
        let html = std::fs::read_to_string(format!("{folder}/{sample}")).unwrap();
        let read = [
            op("read", json!(null)),
            "String(window.__walks)".to_string(),
        ];
        let Some(first) = run(&html, "/acme/jobs/1", COUNT_WALKS, &read) else {
            return;
        };
        // One walk for the fields and one for the signature, however many they are.
        assert_eq!(parsed(&first, 1), 2, "{name} walks the form again");
        let form = parsed(&first, 0);
        check_reading(board, &form);

        let required: Vec<&Value> = form["fields"]
            .as_array()
            .unwrap()
            .iter()
            .filter(|field| field["required"] == true)
            .collect();
        // Fields that take the board's own script; a recorded page has none.
        let live = board["live"].as_array().cloned().unwrap_or_default();
        let entries: Vec<Value> = required
            .iter()
            .filter(|field| !live.contains(&field["key"]))
            .map(|field| answer(field).unwrap_or_else(|| panic!("{name}: {}", field["key"])))
            .collect();
        let at = json!({ "hosts": ["hh.ru"], "path": "/acme/jobs/1" });
        let scripts = [
            op("fill", json!({ "entries": entries })),
            op("job", json!(null)),
            op("submit", at),
            "JSON.stringify({ net: window.__net, pressed: window.__pressed || null })".to_string(),
        ];
        let out = run(&html, "/acme/jobs/1", CLOSED_NETWORK, &scripts).unwrap();
        let results = parsed(&out, 1)["results"].clone();
        for entry in &entries {
            let key = entry["key"].as_str().unwrap();
            assert_eq!(results[key], "set", "{name} {key}");
        }
        let after = parsed(&out, 3);
        assert_eq!(after["net"], json!([]), "{name}");
        let pressed = parsed(&out, 2)["state"] == "clicked";
        let by_app = board["sends"] != "candidate";
        assert_eq!(pressed, by_app, "{name} {}", parsed(&out, 2));
        if by_app {
            assert_eq!(after["pressed"], board["send"], "{name}");
        }
    }
}
