//! B802: the fixed page scripts that put a new «О себе» into the candidate's
//! own LinkedIn profile.
//!
//! The form was captured live on 22.12.2026: a dialog with LinkedIn's
//! ProseMirror editor (one paragraph per line, tiptap's instance on the node)
//! and one «Save». The scripts accept only exactly one such field (or one
//! textarea) with exactly one «Save» in its container and answer
//! `layout_unknown` to anything else. No live write has confirmed it yet, so
//! the runner stays off in release builds.

use crate::hh_apply_scripts::literal;

/// Shared prelude: sign-in and security checks are the candidate's, never ours.
fn wrap(body: &str) -> String {
    format!(
        "(function(){{try{{var path=location.pathname;\
if(!/(^|\\.)linkedin\\.com$/.test(location.hostname))return {{code:'target_redirect_rejected'}};\
if(/^\\/checkpoint(\\/|$)/.test(path)||document.querySelector('iframe[src*=\"captcha\"],#captcha-internal'))return {{code:'captcha'}};\
if(/^\\/(login|uas|authwall|signup)(\\/|$)/.test(path))return {{code:'not_signed_in'}};\
var seen=function(e){{return e.getClientRects().length>0;}};\
var all=function(root,s){{return Array.prototype.filter.call(root.querySelectorAll(s),seen);}};\
{body}}}catch(e){{return {{code:'script_error'}};}}}})()"
    )
}

/// The one editable field and the container that also holds «Save».
fn form() -> String {
    format!("var FIELDS={fields};{FORM_BODY}", fields = literal(FIELDS))
}

/// The one field the scripts know: a textarea or LinkedIn's editor.
const FIELDS: &str = r#"textarea,div.ProseMirror[role="textbox"]"#;

const FORM_BODY: &str = "if(!/^\\/in\\/[^\\/]+\\/edit\\/forms\\/summary\\//.test(path))return {code:'editor_missing'};\
var boxes=all(document,FIELDS);if(!boxes.length)return {code:'waiting'};\
if(boxes.length!==1)return {code:'layout_unknown'};\
var el=boxes[0];if(el.disabled||el.readOnly)return {code:'field_locked'};\
var area=el.tagName==='TEXTAREA';\
var value=function(){if(area)return el.value;var lines=[];\
for(var p=el.firstElementChild;p;p=p.nextElementSibling){if(p.tagName!=='P')return null;\
var line='';p.childNodes.forEach(function(n){if(n.nodeName!=='BR')line+=n.textContent;\
else if(!/ProseMirror-trailingBreak/.test(n.className))line+='\\n';});lines.push(line);}\
return lines.join('\\n');};if(value()===null)return {code:'layout_unknown'};\
var saves=[],box=el.parentElement;\
for(;box&&box!==document.documentElement;box=box.parentElement){\
saves=all(box,'button').filter(function(b){return /^(save|сохранить)$/i.test(b.textContent.trim());});\
if(saves.length)break;}\
if(saves.length!==1||all(box,'input[type=\"checkbox\"],[role=\"switch\"]').length)return {code:'layout_unknown'};";

/// Polled on `/in/me/`: the slug LinkedIn redirected to, the signed-in account.
pub fn own_profile_script() -> String {
    wrap(
        "var m=path.match(/^\\/in\\/([^\\/]+)\\/?$/);if(!m||m[1]==='me')return {code:'waiting'};\
return {code:'read',value:m[1]};",
    )
}

/// Polled: puts `text` into the field, only over the text the import knows.
/// The editor is not editable while the form is still loading: waited out.
pub fn fill_script(was: &str, text: &str) -> String {
    wrap(&format!(
        "{form}var norm=function(s){{return s.replace(/\\s+/g,' ').trim();}};\
if(value()!=={text}&&norm(value())!==norm({was}))return {{code:'changed_since_import'}};\
if(area){{if(el.maxLength>0&&{text}.length>el.maxLength)return {{code:'text_too_long'}};\
Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(el,{text});\
el.dispatchEvent(new Event('input',{{bubbles:true}}));el.dispatchEvent(new Event('change',{{bubbles:true}}));}}\
else{{if(el.getAttribute('contenteditable')!=='true')return {{code:'waiting'}};\
var ed=el.editor;if(!ed||!ed.commands)return {{code:'layout_unknown'}};\
ed.commands.setContent({{type:'doc',content:{text}.split('\\n').map(function(l){{\
return {{type:'paragraph',content:l?[{{type:'text',text:l}}]:[]}};}})}},true);}}\
return {{code:value()==={text}?'field_set':'field_not_kept'}};",
        form = form(),
        was = literal(was),
        text = literal(text),
    ))
}

/// Polled: presses «Save» once, only while the field still holds `text`.
pub fn save_script(text: &str) -> String {
    wrap(&format!(
        "if(window.__oqLiSaved)return {{code:'save_clicked'}};\
{form}if(value()!=={text})return {{code:'field_not_kept'}};\
if(el.getAttribute('aria-invalid')==='true')return {{code:'field_invalid'}};\
var b=saves[0];if(b.disabled||b.getAttribute('aria-disabled')==='true')return {{code:'waiting'}};\
window.__oqLiSaved=1;b.click();return {{code:'save_clicked'}};",
        form = form(),
        text = literal(text),
    ))
}

/// Polled after the press: LinkedIn closes the form once the save went through.
pub fn saved_script() -> String {
    wrap(&format!(
        "var left=all(document,{fields});if(!left.length)return {{code:'saved'}};\
if(left[0].getAttribute('aria-invalid')==='true')return {{code:'field_invalid'}};return {{code:'waiting'}};",
        fields = literal(FIELDS),
    ))
}

/// Reads the field back from a freshly opened form.
pub fn read_script() -> String {
    wrap(&format!("{}return {{code:'read',value:value()}};", form()))
}

#[cfg(test)]
#[path = "linkedin_edit_scripts_tests.rs"]
mod tests;
