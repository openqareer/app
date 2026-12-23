//! Synthetic markup: LinkedIn's edit form has not been captured yet, so these
//! tests prove the refusals and the order of steps, not LinkedIn's layout.

use super::*;
use crate::hh_jsdom_harness::{clicks, codes, run_on};

const FORM: &str = "https://www.linkedin.com/in/me/edit/forms/summary/new/";

fn answers(html: &str, url: &str, scripts: &[String]) -> Option<serde_json::Value> {
    run_on(html, url, "", scripts)
}

#[test]
fn fills_the_only_field_and_presses_save_once() {
    let html = r#"<div role="dialog"><textarea id="t">Было</textarea>
<button id="cancel">Cancel</button><button id="save">Save</button></div>"#;
    let Some(out) = answers(
        html,
        FORM,
        &[
            fill_script("Было", "Стало\n\"два\""),
            save_script("Стало\n\"два\""),
            save_script("Стало\n\"два\""),
            read_script(),
            saved_script(),
        ],
    ) else {
        return;
    };
    assert_eq!(
        codes(&out),
        [
            "field_set",
            "save_clicked",
            "save_clicked",
            "read",
            "waiting"
        ]
    );
    assert_eq!(clicks(&out), ["save"]);
    assert_eq!(out["results"][3]["value"], "Стало\n\"два\"");
}

#[test]
fn refuses_every_unfamiliar_form_without_touching_it() {
    let text = "<textarea></textarea>";
    let save = "<button>Save</button>";
    for (html, expected) in [
        (format!("<div>{text}{text}{save}</div>"), "layout_unknown"),
        (format!("<div>{text}</div>"), "layout_unknown"),
        (format!("<div>{text}{save}{save}</div>"), "layout_unknown"),
        (
            format!("<div>{text}<input type=\"checkbox\">{save}</div>"),
            "layout_unknown",
        ),
        (
            format!("<div><textarea readonly></textarea>{save}</div>"),
            "field_locked",
        ),
        (
            format!("<div><textarea maxlength=\"2\"></textarea>{save}</div>"),
            "text_too_long",
        ),
        (format!("<div>{save}</div>"), "waiting"),
    ] {
        let Some(out) = answers(&html, FORM, &[fill_script("", "Текст")]) else {
            return;
        };
        assert_eq!(codes(&out), [expected], "{html}");
        assert!(clicks(&out).is_empty());
        assert_eq!(out["typed"].as_array().map(Vec::len), Some(0));
    }
}

#[test]
fn does_not_save_a_text_that_changed_after_filling() {
    let html = "<div><textarea>другое</textarea><button>Save</button></div>";
    let Some(out) = answers(html, FORM, &[save_script("Текст")]) else {
        return;
    };
    assert_eq!(codes(&out), ["field_not_kept"]);
    assert!(clicks(&out).is_empty());
}

#[test]
fn stops_on_sign_in_security_check_and_other_pages() {
    let html = "<div><textarea></textarea><button>Save</button></div>";
    for (url, expected) in [
        ("https://www.linkedin.com/checkpoint/challenge/1", "captcha"),
        ("https://www.linkedin.com/authwall", "not_signed_in"),
        ("https://www.linkedin.com/login", "not_signed_in"),
        (
            "https://www.linkedin.com/in/me/edit/intro/",
            "editor_missing",
        ),
        (
            "https://linkedin.com.evil.example/in/me/edit/forms/summary/new/",
            "target_redirect_rejected",
        ),
    ] {
        let Some(out) = answers(html, url, &[fill_script("", "Текст")]) else {
            return;
        };
        assert_eq!(codes(&out), [expected], "{url}");
    }
}

#[test]
fn reads_the_own_profile_address_after_the_me_redirect() {
    let script = [own_profile_script()];
    let Some(out) = answers("<main></main>", "https://www.linkedin.com/in/me/", &script) else {
        return;
    };
    assert_eq!(codes(&out), ["waiting"]);
    let out = answers(
        "<main></main>",
        "https://www.linkedin.com/in/ivan/",
        &script,
    )
    .unwrap();
    assert_eq!(out["results"][0]["value"], "ivan");
}

#[test]
fn does_not_replace_a_text_the_import_does_not_know() {
    let html = "<div><textarea>Своя новая правка</textarea><button>Save</button></div>";
    let Some(out) = answers(html, FORM, &[fill_script("Из импорта", "Стало")]) else {
        return;
    };
    assert_eq!(codes(&out), ["changed_since_import"]);
    assert_eq!(out["typed"].as_array().map(Vec::len), Some(0));
}

/// The «О себе» form as captured 22.12.2026, its texts replaced: LinkedIn's
/// editor is a ProseMirror block with one paragraph per line, no textarea.
fn editor(paragraphs: &str, editable: bool) -> String {
    format!(
        r#"<dialog data-testid="dialog" open><button aria-label="Dismiss" id="dismiss"></button>
<h2>Edit about</h2><div data-testid="ui-core-tiptap-text-editor-wrapper">
<div contenteditable="{editable}" role="textbox" aria-label="About" class="tiptap ProseMirror" id="field">{paragraphs}</div></div>
<div role="button" tabindex="0">Get writing suggestions</div><p>1,872/2,600</p>
<button type="button" id="save"><span>Save</span></button></dialog>"#
    )
}

/// Tiptap hangs its editor on the node; `setContent` redraws the paragraphs.
const TIPTAP: &str = r#"var f=document.getElementById('field');if(f)f.editor={commands:{setContent:function(d){
f.innerHTML='';d.content.forEach(function(p){var el=document.createElement('p');
el.textContent=(p.content||[]).map(function(t){return t.text;}).join('');f.appendChild(el);});}}};"#;

const PARAGRAPHS: &str = r#"<p>Первая строка</p><p><br class="ProseMirror-trailingBreak"></p><p>• Третья<br>четвёртая</p>"#;
const AS_TEXT: &str = "Первая строка\n\n• Третья\nчетвёртая";

#[test]
fn reads_and_replaces_the_text_of_linkedins_editor() {
    let next = format!("{AS_TEXT}\nИтог.");
    let Some(out) = run_on(
        &editor(PARAGRAPHS, true),
        FORM,
        TIPTAP,
        &[
            read_script(),
            fill_script(AS_TEXT, &next),
            read_script(),
            save_script(&next),
            saved_script(),
        ],
    ) else {
        return;
    };
    assert_eq!(
        codes(&out),
        ["read", "field_set", "read", "save_clicked", "waiting"]
    );
    assert_eq!(out["results"][0]["value"], AS_TEXT);
    assert_eq!(out["results"][2]["value"], next);
    assert_eq!(clicks(&out), ["save"]);
}

#[test]
fn waits_while_the_editor_is_not_editable_yet_and_refuses_unknown_blocks() {
    let Some(out) = run_on(
        &editor(PARAGRAPHS, false),
        FORM,
        TIPTAP,
        &[read_script(), fill_script(AS_TEXT, "Новый")],
    ) else {
        return;
    };
    assert_eq!(codes(&out), ["read", "waiting"]);
    let list = editor("<ul><li>пункт</li></ul>", true);
    let out = run_on(&list, FORM, TIPTAP, &[read_script()]).unwrap();
    assert_eq!(codes(&out), ["layout_unknown"]);
    // The paragraphs alone, without tiptap's editor, are never typed into.
    let out = run_on(
        &editor(PARAGRAPHS, true),
        FORM,
        "",
        &[fill_script(AS_TEXT, "Новый")],
    )
    .unwrap();
    assert_eq!(codes(&out), ["layout_unknown"]);
}
