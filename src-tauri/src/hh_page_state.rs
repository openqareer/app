//! What the hh.ru read takes from the page state besides the visible markup.
//! hh.ru keeps its state in a `<template>` under `<body>`, outside `<main>`.

/// Runs inside the sanitize script, with `root` the clone about to be read.
///
/// The negotiations page needs the whole state: the response list and the chat
/// ids live only there (B795). A resume page shows three places at most and has
/// no control that unfolds the rest, so every place of this resume is carried
/// over from the state, and nothing else from it (B868). A state of another
/// shape carries none, and the read is then incomplete. Encoded, so the text
/// of a place cannot be mistaken for a part of the page.
pub(crate) const HH_PAGE_STATE: &str = r#"
if(location.hostname==='hh.ru'&&location.pathname.indexOf('/applicant/negotiations')===0){
const state=document.getElementById('HH-Lux-InitialState');
if(state){root.appendChild(state.cloneNode(true));}}
if(/(^|\.)hh\.ru$/.test(location.hostname)&&/^\/resume\/[A-Za-z0-9_-]+\/?$/.test(location.pathname)){
root.querySelectorAll('template').forEach(function(node){node.remove();});
try{
const box=document.getElementById('HH-Lux-InitialState');
const data=box?JSON.parse((box.content||box).textContent):null;
const list=data&&data.applicantResume&&data.applicantResume.experience;
const text=function(value){return typeof value==='string';};
const optional=function(value){return value===null||value===undefined||text(value);};
if(Array.isArray(list)&&list.every(function(place){
return place&&text(place.companyName)&&text(place.position)&&text(place.startDate)&&optional(place.endDate)&&optional(place.description);})){
const holder=document.createElement('pre');
holder.setAttribute('data-qa','oq-resume-places');
holder.textContent=encodeURIComponent(JSON.stringify(list.map(function(place){
return {companyName:place.companyName,position:place.position,startDate:place.startDate,endDate:place.endDate||'',description:place.description||''};})));
root.appendChild(holder);}
}catch(e){}}
"#;

#[cfg(test)]
mod tests {
    use crate::connector_session::page_sanitize_script;
    use crate::hh_jsdom_harness::run;
    use serde_json::json;

    /// Fictitious: a folded resume page shows three places, its state has four.
    fn folded_page() -> String {
        let places: Vec<_> = ["Верфь", "Банк", "Склад", "Мастерская"]
            .iter()
            .map(|name| {
                json!({"companyName": name, "position": "Директор", "startDate": "2020-03-01",
                       "endDate": null, "description": "Вёл \"док\" <1> & 2", "id": 7})
            })
            .collect();
        let state = json!({"applicantResume": {"experience": places, "phone": "+7 000"}});
        let cards = r#"<div data-qa="profile-experience-company-card">x</div>"#.repeat(3);
        format!(r#"<template id="page">{state}</template><main>{cards}</main>"#)
    }

    /// The harness puts its own signed-in state first: the page one replaces it.
    const SETUP: &str = "document.getElementById('HH-Lux-InitialState').remove();\
document.getElementById('page').id='HH-Lux-InitialState';";

    /// The body the app would get, and the places it carries.
    fn read(path: &str) -> Option<(String, serde_json::Value)> {
        read_with(path, &folded_page(), SETUP)
    }

    fn read_with(path: &str, page: &str, setup: &str) -> Option<(String, serde_json::Value)> {
        let script = format!(
            "(function(){{const body={};const holder=new DOMParser().parseFromString(body,'text/html')\
.querySelector('[data-qa=oq-resume-places]');return {{body:body,places:holder?\
JSON.parse(decodeURIComponent(holder.textContent)):null}};}})()",
            page_sanitize_script("hh")
        );
        let out = run(page, path, setup, &[script])?;
        assert!(out["clicks"].as_array().is_some_and(Vec::is_empty));
        let result = &out["results"][0];
        let body = result["body"].as_str().unwrap_or_default().to_string();
        Some((body, result["places"].clone()))
    }

    #[test]
    fn a_resume_read_carries_every_place_and_nothing_else_from_the_state() {
        let Some((body, places)) = read("/resume/0a1b2c") else {
            return;
        };
        assert_eq!(places.as_array().map(Vec::len), Some(4));
        assert_eq!(places[3]["companyName"], "Мастерская");
        assert_eq!(places[3]["description"], "Вёл \"док\" <1> & 2");
        assert_eq!(places[3]["endDate"], "");
        assert_eq!(places[3].as_object().map(|place| place.len()), Some(5));
        assert!(!body.contains("+7 000"));
    }

    #[test]
    fn other_hh_pages_carry_no_places() {
        for path in [
            "/applicant/resumes",
            "/resume/0a1b2c/edit/experience",
            "/vacancy/1",
        ] {
            let Some((body, places)) = read(path) else {
                return;
            };
            assert!(places.is_null(), "{path}");
            assert!(!body.contains("oq-resume-places"), "{path}");
        }
    }

    #[test]
    fn a_state_of_another_shape_carries_no_places() {
        let another = "const state=document.getElementById('HH-Lux-InitialState');\
const data=JSON.parse(state.content.textContent);\
data.applicantResume.experience[2].position=[{string:'Директор'}];\
state.content.textContent=JSON.stringify(data);";
        let setup = format!("{SETUP}{another}");
        let Some((body, places)) = read_with("/resume/0a1b2c", &folded_page(), &setup) else {
            return;
        };
        assert!(places.is_null());
        assert!(!body.contains("oq-resume-places"));
    }

    #[test]
    fn a_resume_page_without_main_still_keeps_the_state_out() {
        let page = folded_page().replace("main>", "div>");
        let Some((body, places)) = read_with("/resume/0a1b2c", &page, SETUP) else {
            return;
        };
        assert_eq!(places.as_array().map(Vec::len), Some(4));
        assert!(!body.contains("+7 000"));
    }

    #[test]
    fn linkedin_reads_take_nothing_from_hh_state() {
        assert!(!page_sanitize_script("linkedin").contains("HH-Lux-InitialState"));
    }
}
