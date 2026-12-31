//! B787: board families beside Greenhouse. Each address becomes the board's own
//! form page, the one host it lives on and the path shown after acceptance.

use crate::ats_target::AtsTarget;
use tauri::Url;

const TOKEN_MAX: usize = 120;

fn is_token(value: &str) -> bool {
    !value.is_empty()
        && value.len() <= TOKEN_MAX
        && value.starts_with(|first: char| first.is_ascii_alphanumeric())
        && value
            .bytes()
            .all(|byte| byte.is_ascii_alphanumeric() || b"_-.".contains(&byte))
}

fn is_uuid(value: &str) -> bool {
    value.len() == 36
        && value.bytes().enumerate().all(|(at, byte)| match at {
            8 | 13 | 18 | 23 => byte == b'-',
            _ => byte.is_ascii_hexdigit(),
        })
}

fn target(
    adapter: &'static str,
    host: &str,
    entry_path: &str,
    confirmation_path: String,
) -> AtsTarget {
    AtsTarget {
        adapter,
        entry_url: format!("https://{host}{entry_path}"),
        hosts: vec![host.to_string()],
        confirmation_path,
        post_path: None,
    }
}

fn ashby(host: &str, parts: &[&str]) -> Option<AtsTarget> {
    let [board, job, rest @ ..] = parts else {
        return None;
    };
    let known = matches!(rest, [] | ["application"]);
    if !known || !is_token(board) || !is_uuid(job) {
        return None;
    }
    let path = format!("/{board}/{job}/application");
    Some(target("ashby", host, &path, String::new()))
}

fn lever(host: &str, parts: &[&str]) -> Option<AtsTarget> {
    let [board, job, rest @ ..] = parts else {
        return None;
    };
    let known = matches!(rest, [] | ["apply"] | ["thanks"]);
    if !known || !is_token(board) || !is_uuid(job) {
        return None;
    }
    Some(target(
        "lever",
        host,
        &format!("/{board}/{job}/apply"),
        format!("/{board}/{job}/thanks"),
    ))
}

fn recruitee(host: &str, parts: &[&str]) -> Option<AtsTarget> {
    let ["o", job, rest @ ..] = parts else {
        return None;
    };
    if !matches!(rest, [] | ["c", "new"]) || !is_token(job) {
        return None;
    }
    let path = format!("/o/{job}/c/new");
    let confirmation = format!("/o/{job}/applied");
    Some(target("recruitee", host, &path, confirmation))
}

fn teamtailor(host: &str, parts: &[&str]) -> Option<AtsTarget> {
    let ["jobs", job, rest @ ..] = parts else {
        return None;
    };
    let numbered = job.starts_with(|first: char| first.is_ascii_digit());
    if !matches!(rest, [] | ["applications", "new"]) || !is_token(job) || !numbered {
        return None;
    }
    let path = format!("/jobs/{job}/applications");
    Some(AtsTarget {
        post_path: Some("/applications".to_string()),
        ..target("teamtailor", host, &format!("{path}/new"), String::new())
    })
}

/// The short address names no company; the board's own page always does.
fn workable(host: &str, parts: &[&str], board: Option<&str>) -> Option<AtsTarget> {
    let (company, job, rest) = match parts {
        ["j", job, rest @ ..] => (board?, job, rest),
        [company, "j", job, rest @ ..] => (*company, job, rest),
        _ => return None,
    };
    if !is_token(company) || !is_token(job) || !matches!(rest, [] | ["apply"]) {
        return None;
    }
    let path = format!("/{company}/j/{job}/apply");
    Some(target("workable", host, &path, String::new()))
}

fn pinpoint(host: &str, parts: &[&str]) -> Option<AtsTarget> {
    let (prefix, job, rest) = match parts {
        ["postings", job, rest @ ..] => (String::new(), job, rest),
        [locale, "postings", job, rest @ ..] if is_token(locale) => {
            (format!("/{locale}"), job, rest)
        }
        _ => return None,
    };
    if !is_uuid(job) || !matches!(rest, [] | ["applications", "new"]) {
        return None;
    }
    let path = format!("{prefix}/postings/{job}/applications");
    Some(AtsTarget {
        post_path: Some(path.clone()),
        ..target("pinpoint", host, &format!("{path}/new"), String::new())
    })
}

/// Breezy names a job by a twelve-character id that starts its address.
fn breezy(host: &str, parts: &[&str]) -> Option<AtsTarget> {
    let ["p", job, rest @ ..] = parts else {
        return None;
    };
    let id = job.split('-').next().unwrap_or_default();
    let known = id.len() == 12 && id.bytes().all(|byte| byte.is_ascii_hexdigit());
    if !matches!(rest, [] | ["apply"]) || !is_token(job) || !known {
        return None;
    }
    let path = format!("/p/{job}/apply");
    let confirmation = format!("{path}/submitted");
    Some(target("breezy", host, &path, confirmation))
}

/// Zoho Recruit opens the form on the job's own page, after «I'm interested».
fn zoho(host: &str, parts: &[&str]) -> Option<AtsTarget> {
    let ["jobs", portal, job, rest @ ..] = parts else {
        return None;
    };
    let number = !job.is_empty() && job.bytes().all(|byte| byte.is_ascii_digit());
    if !number || rest.len() > 1 || !is_token(portal) {
        return None;
    }
    let path = format!("/jobs/{portal}/{job}");
    Some(target("zoho", host, &path, String::new()))
}

/// Personio keeps the form on the job's own page of the company's host.
fn personio(host: &str, parts: &[&str]) -> Option<AtsTarget> {
    let ["job", job] = parts else {
        return None;
    };
    if job.is_empty() || !job.bytes().all(|byte| byte.is_ascii_digit()) {
        return None;
    }
    Some(target(
        "personio",
        host,
        &format!("/job/{job}"),
        String::new(),
    ))
}

/// Manatal's careers pages name the company and the job in the path.
fn manatal(host: &str, parts: &[&str]) -> Option<AtsTarget> {
    let [company, "job", job, rest @ ..] = parts else {
        return None;
    };
    if !matches!(rest, [] | ["apply"]) || !is_token(company) || !is_token(job) {
        return None;
    }
    let path = format!("/{company}/job/{job}/apply");
    Some(target("manatal", host, &path, String::new()))
}

/// JazzHR keeps the form on the job's own page; the words after the id are free.
fn jazzhr(host: &str, parts: &[&str]) -> Option<AtsTarget> {
    let ["apply", job, rest @ ..] = parts else {
        return None;
    };
    if rest.len() > 1 || !is_token(job) {
        return None;
    }
    Some(target(
        "jazzhr",
        host,
        &format!("/apply/{job}"),
        String::new(),
    ))
}

/// The form opens on the job's own page; it thanks there too (`thanks_in_place`).
fn bamboohr(host: &str, parts: &[&str]) -> Option<AtsTarget> {
    let ["careers", job] = parts else {
        return None;
    };
    let numbered = job.len() <= 12 && job.bytes().all(|byte| byte.is_ascii_digit());
    numbered.then(|| target("bamboohr", host, &format!("/careers/{job}"), String::new()))
}

/// The form is addressed by the posting's uuid (`ats_smartrecruiters` finds it).
fn smartrecruiters(host: &str, parts: &[&str]) -> Option<AtsTarget> {
    let ["oneclick-ui", "company", company, "publication", posting] = parts else {
        return None;
    };
    if !is_token(company) || !is_uuid(posting) {
        return None;
    }
    let path = format!("/oneclick-ui/company/{company}/publication/{posting}");
    let confirmation = format!("{path}/success");
    Some(target("smartrecruiters", host, &path, confirmation))
}

/// Every employer's jobs live on one host; the last page of the form names the
/// same vacancy under `Success`.
fn paylocity(host: &str, parts: &[&str]) -> Option<AtsTarget> {
    let [app, jobs, page, job, ..] = parts else {
        return None;
    };
    let known = app.eq_ignore_ascii_case("recruiting")
        && jobs.eq_ignore_ascii_case("jobs")
        && ["details", "apply"].contains(&page.to_ascii_lowercase().as_str())
        && job.len() <= 12
        && job.bytes().all(|byte| byte.is_ascii_digit());
    let path = |page: &str| format!("/Recruiting/Jobs/{page}/{job}");
    known.then(|| target("paylocity", host, &path("Apply"), path("Success")))
}

/// The page drops `en-US` from its address on the first step and keeps any other
/// language: the form opens the way it goes on.
fn dayforce(host: &str, parts: &[&str]) -> Option<AtsTarget> {
    let is_language = |part: &str| {
        matches!(part.as_bytes(), [a, b, b'-', c, d]
            if [a, b, c, d].iter().all(|byte| byte.is_ascii_alphabetic()))
    };
    let (language, rest) = match parts {
        [language, rest @ ..] if rest.len() > 3 && is_language(language) => (Some(language), rest),
        _ => (None, parts),
    };
    let [company, site, "jobs", job, ..] = rest else {
        return None;
    };
    let numbered = job.len() <= 12 && job.bytes().all(|byte| byte.is_ascii_digit());
    if !is_token(company) || !is_token(site) || !numbered {
        return None;
    }
    let kept = language.filter(|language| !language.eq_ignore_ascii_case("en-US"));
    let prefix = kept
        .map(|language| format!("/{language}"))
        .unwrap_or_default();
    let path = format!("{prefix}/{company}/{site}/jobs/{job}/apply");
    let confirmation = format!("{path}/success");
    Some(target(
        "dayforce",
        host,
        &format!("{path}/manualApplication"),
        confirmation,
    ))
}

/// `<company>.<two letters>.teamtailor.com`: the same vendor's regional host.
fn regional_teamtailor(host: &str) -> bool {
    host.strip_suffix(".teamtailor.com")
        .and_then(|name| name.rsplit_once('.'))
        .is_some_and(|(company, region)| {
            is_token(company)
                && !company.contains('.')
                && company != "www"
                && region.len() == 2
                && region.bytes().all(|byte| byte.is_ascii_lowercase())
        })
}

/// A board that serves the whole site on the employer's own domain. The caller
/// has proven that the domain is the board's (`ats_embed`).
pub fn self_hosted(adapter: &str, url: &Url) -> Option<AtsTarget> {
    let host = url.host_str()?;
    let parts: Vec<&str> = url
        .path()
        .split('/')
        .filter(|part| !part.is_empty())
        .collect();
    match adapter {
        "teamtailor" => teamtailor(host, &parts),
        "recruitee" => recruitee(host, &parts),
        _ => None,
    }
}

/// The address the window opens. SmartRecruiters answers 400 to its form page
/// unless the address also names the company in `dcr_ci`, so the parameter is
/// added here: the address that names the vacancy stays without it, and the
/// board's own steps may drop it. Dayforce shows its form at once, past the
/// choice of signing in, only when the address says how the candidate applies.
pub fn window_url(target: &AtsTarget) -> Option<Url> {
    let mut url = Url::parse(&target.entry_url).ok()?;
    if target.adapter == "dayforce" {
        url.query_pairs_mut()
            .append_pair("applicationSource", "Manual");
    }
    if target.adapter != "smartrecruiters" {
        return Some(url);
    }
    let company = url.path_segments()?.nth(2)?.to_string();
    url.query_pairs_mut().append_pair("dcr_ci", &company);
    Some(url)
}

/// `None` when the host is not one of these boards.
pub fn resolve(url: &Url, board: Option<&str>) -> Option<Result<AtsTarget, String>> {
    let host = url.host_str()?;
    let parts: Vec<&str> = url
        .path()
        .split('/')
        .filter(|part| !part.is_empty())
        .collect();
    let company = |suffix: &str| {
        host.strip_suffix(suffix)
            .is_some_and(|name| is_token(name) && !name.contains('.') && name != "www")
    };
    let found = match host {
        "jobs.ashbyhq.com" => ashby(host, &parts),
        "jobs.lever.co" | "jobs.eu.lever.co" => lever(host, &parts),
        "jobs.smartrecruiters.com" => smartrecruiters(host, &parts),
        "recruiting.paylocity.com" => paylocity(host, &parts),
        "jobs.dayforcehcm.com" => dayforce(host, &parts),
        "apply.workable.com" => workable(host, &parts, board),
        "careers-page.com" | "www.careers-page.com" => manatal(host, &parts),
        _ if company(".zohorecruit.com") || company(".zohorecruit.eu") => zoho(host, &parts),
        _ if company(".zohorecruit.in") || company(".zohorecruit.com.au") => zoho(host, &parts),
        _ if company(".applytojob.com") => jazzhr(host, &parts),
        _ if company(".jobs.personio.de") || company(".jobs.personio.com") => {
            personio(host, &parts)
        }
        _ if company(".breezy.hr") => breezy(host, &parts),
        _ if company(".bamboohr.com") => bamboohr(host, &parts),
        _ if company(".pinpointhq.com") => pinpoint(host, &parts),
        _ if company(".recruitee.com") => recruitee(host, &parts),
        _ if company(".teamtailor.com") || regional_teamtailor(host) => teamtailor(host, &parts),
        _ => return None,
    };
    Some(found.ok_or_else(|| "ats_address_invalid".to_string()))
}

#[cfg(test)]
mod tests {
    use crate::ats_target::{is_confirmation, on_target, resolve, thanks_in_place};

    const JOB: &str = "fca52e03-9e9d-4dcd-bda8-c27dbdd0e0a4";

    #[test]
    fn every_board_opens_its_own_form_on_one_host() {
        let ashby = format!("https://jobs.ashbyhq.com/acme/{JOB}");
        let lever = format!("https://jobs.eu.lever.co/acme/{JOB}");
        let cases = [
            (
                format!("{ashby}?utm=x"),
                "ashby",
                format!("{ashby}/application"),
            ),
            (
                format!("{ashby}/application"),
                "ashby",
                format!("{ashby}/application"),
            ),
            (lever.clone(), "lever", format!("{lever}/apply")),
            (
                "https://apply.workable.com/acme/j/81B4".into(),
                "workable",
                "https://apply.workable.com/acme/j/81B4/apply".into(),
            ),
            (
                format!("https://acme.pinpointhq.com/en/postings/{JOB}"),
                "pinpoint",
                format!("https://acme.pinpointhq.com/en/postings/{JOB}/applications/new"),
            ),
            (
                "https://acme.applytojob.com/apply/AbCdEf/AI-Engineer".into(),
                "jazzhr",
                "https://acme.applytojob.com/apply/AbCdEf".into(),
            ),
            (
                "https://www.careers-page.com/acme-hr/job/63698R9W".into(),
                "manatal",
                "https://www.careers-page.com/acme-hr/job/63698R9W/apply".into(),
            ),
            (
                "https://acme.jobs.personio.de/job/2732827?language=en".into(),
                "personio",
                "https://acme.jobs.personio.de/job/2732827".into(),
            ),
            (
                "https://acme.zohorecruit.com/jobs/Careers/810857000001176059/Engineer?source=CareerSite".into(),
                "zoho",
                "https://acme.zohorecruit.com/jobs/Careers/810857000001176059".into(),
            ),
            (
                "https://acme.recruitee.com/o/engineer-3".into(),
                "recruitee",
                "https://acme.recruitee.com/o/engineer-3/c/new".into(),
            ),
            (
                "https://acme.teamtailor.com/jobs/877-tech".into(),
                "teamtailor",
                "https://acme.teamtailor.com/jobs/877-tech/applications/new".into(),
            ),
        ];
        for (url, adapter, entry) in cases {
            let target = resolve(&url, None).unwrap();
            assert_eq!(target.adapter, adapter);
            assert_eq!(target.entry_url, entry);
            assert_eq!(target.hosts.len(), 1, "{url}");
        }
        let target = resolve(&lever, None).unwrap();
        assert_eq!(target.confirmation_path, format!("/acme/{JOB}/thanks"));
    }

    #[test]
    fn dayforce_opens_the_form_the_way_its_steps_go_on() {
        let base = "https://jobs.dayforcehcm.com";
        let form = "acme/CANDIDATEPORTAL/jobs/3268/apply";
        for (path, kept) in [
            ("en-US/acme/CANDIDATEPORTAL/jobs/3268", ""),
            ("acme/CANDIDATEPORTAL/jobs/3268", ""),
            ("en-US/acme/CANDIDATEPORTAL/jobs/3268/apply?x=1", ""),
            ("fr-CA/acme/CANDIDATEPORTAL/jobs/3268", "fr-CA/"),
        ] {
            let target = resolve(&format!("{base}/{path}"), None).unwrap();
            assert_eq!(target.adapter, "dayforce");
            let entry = format!("{base}/{kept}{form}/manualApplication");
            assert_eq!(target.entry_url, entry);
            let opened = super::window_url(&target).unwrap();
            assert_eq!(opened.as_str(), format!("{entry}?applicationSource=Manual"));
            assert!(on_target(&target, &format!("{entry}?step=1")));
            let sent = format!("{base}/{kept}{form}/success?withAcc=false");
            assert!(is_confirmation(&target, &sent));
            assert!(!is_confirmation(&target, &sent.replace("3268", "3269")));
        }
        for path in ["en-US/acme/CANDIDATEPORTAL", "acme/x/jobs/y1", "jobs/3268"] {
            assert!(resolve(&format!("{base}/{path}"), None).is_err());
        }
    }

    #[test]
    fn paylocity_opens_the_form_of_the_named_vacancy_only() {
        let base = "https://recruiting.paylocity.com";
        for path in [
            "Recruiting/Jobs/Details/4664734",
            "recruiting/jobs/apply/4664734",
            "Recruiting/Jobs/Details/4664734/Acme-Inc/Engineer?source=x",
        ] {
            let target = resolve(&format!("{base}/{path}"), None).unwrap();
            assert_eq!(target.adapter, "paylocity");
            assert_eq!(
                target.entry_url,
                format!("{base}/Recruiting/Jobs/Apply/4664734")
            );
            let sent = |job: &str| format!("{base}/Recruiting/Jobs/Success/{job}?source=x");
            assert!(is_confirmation(&target, &sent("4664734")));
            assert!(!is_confirmation(&target, &sent("4664735")));
            assert!(!on_target(
                &target,
                &format!("{base}/Recruiting/Jobs/Apply/1")
            ));
        }
        for path in ["Recruiting/Jobs/All/12", "Recruiting/Jobs/Apply/x1"] {
            assert!(resolve(&format!("{base}/{path}"), None).is_err());
        }
    }

    #[test]
    fn breezy_bamboohr_and_smartrecruiters_keep_to_one_vacancy() {
        let breezy = resolve("https://acme.breezy.hr/p/3b2baa070de8-engineer?src=x", None).unwrap();
        assert_eq!(
            breezy.entry_url,
            "https://acme.breezy.hr/p/3b2baa070de8-engineer/apply"
        );
        assert!(is_confirmation(
            &breezy,
            "https://acme.breezy.hr/p/3b2baa070de8-engineer/apply/submitted"
        ));
        for url in [
            "https://other.breezy.hr/p/3b2baa070de8-engineer/apply/submitted",
            "https://acme.breezy.hr/p/3b2baa070de9-engineer/apply/submitted",
            "https://app.breezy.hr/api/apply/linkedin?position_id=3b2baa070de8",
        ] {
            assert!(!on_target(&breezy, url), "{url}");
        }
        let bamboo = resolve("https://acme.bamboohr.com/careers/133?source=indeed", None).unwrap();
        assert_eq!(bamboo.entry_url, "https://acme.bamboohr.com/careers/133");
        assert!(!on_target(
            &bamboo,
            "https://acme.bamboohr.com/careers/1334"
        ));
        assert!(!is_confirmation(&bamboo, &bamboo.entry_url));
        assert!(thanks_in_place(&bamboo, &bamboo.entry_url));
        for url in [
            format!("https://jobs.ashbyhq.com/acme/{JOB}"),
            "https://apply.workable.com/acme/j/81B4".into(),
            "https://acme.teamtailor.com/jobs/877-tech".into(),
            format!("https://acme.pinpointhq.com/en/postings/{JOB}"),
        ] {
            let target = resolve(&url, None).unwrap();
            assert!(thanks_in_place(&target, &target.entry_url), "{url}");
            assert!(!thanks_in_place(&target, &url), "{url}");
        }
        let recruitee = resolve("https://acme.recruitee.com/o/engineer-3", None).unwrap();
        assert!(is_confirmation(
            &recruitee,
            "https://acme.recruitee.com/o/engineer-3/applied"
        ));
        assert!(!is_confirmation(
            &recruitee,
            "https://acme.recruitee.com/o/engineer-4/applied"
        ));
        assert!(!thanks_in_place(
            &bamboo,
            "https://other.bamboohr.com/careers/90"
        ));
        assert!(!thanks_in_place(&bamboo, &format!("{}1", bamboo.entry_url)));
        assert!(!thanks_in_place(&breezy, &breezy.entry_url));
        let form =
            format!("https://jobs.smartrecruiters.com/oneclick-ui/company/Acme/publication/{JOB}");
        let smart = resolve(&format!("{form}?dcr_ci=Acme"), None).unwrap();
        assert_eq!(smart.entry_url, form);
        assert!(on_target(&smart, &format!("{form}/screening")));
        assert!(is_confirmation(&smart, &format!("{form}/success")));
        let opened = super::window_url(&smart).unwrap();
        assert_eq!(opened.as_str(), format!("{form}?dcr_ci=Acme"));
        assert!(on_target(&smart, opened.as_str()));
        assert_eq!(
            super::window_url(&bamboo).unwrap().as_str(),
            bamboo.entry_url
        );
        for url in [
            "https://jobs.smartrecruiters.com/Acme/744000163561569-engineer",
            "https://acme.breezy.hr/p/3b2baa070de8-engineer/apply/submitted",
            "https://acme.breezy.hr/p/not-an-id",
            "https://acme.bamboohr.com/careers/list",
        ] {
            assert_eq!(
                resolve(url, None).unwrap_err(),
                "ats_address_invalid",
                "{url}"
            );
        }
    }

    #[test]
    fn a_proven_employer_domain_keeps_to_itself() {
        let url = tauri::Url::parse("https://careers.acme.example/jobs/877-tech").unwrap();
        let form = super::self_hosted("teamtailor", &url).unwrap();
        assert_eq!(
            form.entry_url,
            "https://careers.acme.example/jobs/877-tech/applications/new"
        );
        assert_eq!(form.hosts, ["careers.acme.example"]);
        assert_eq!(form.post_path.as_deref(), Some("/applications"));
        assert!(!on_target(
            &form,
            "https://acme.teamtailor.com/jobs/877-tech"
        ));
        let url = tauri::Url::parse("https://jobs.acme.example/o/engineer").unwrap();
        let form = super::self_hosted("recruitee", &url).unwrap();
        assert!(is_confirmation(
            &form,
            "https://jobs.acme.example/o/engineer/applied"
        ));
        assert!(super::self_hosted("teamtailor", &url).is_none());
        assert!(super::self_hosted("lever", &url).is_none());
    }

    #[test]
    fn other_pages_of_the_same_hosts_are_refused() {
        for url in [
            "https://jobs.ashbyhq.com/acme".to_string(),
            "https://jobs.ashbyhq.com/acme/1".to_string(),
            format!("https://jobs.lever.co/acme/{JOB}/other"),
            format!("https://jobs.lever.co/..%2Fevil/{JOB}"),
            "https://acme.recruitee.com/admin".to_string(),
            "https://acme.teamtailor.com/jobs/new".to_string(),
        ] {
            assert_eq!(
                resolve(&url, None).unwrap_err(),
                "ats_address_invalid",
                "{url}"
            );
        }
        let regional = resolve("https://acme.na.teamtailor.com/jobs/877-tech", None).unwrap();
        assert_eq!(regional.hosts, ["acme.na.teamtailor.com"]);
        for url in [
            "https://a.b.na.teamtailor.com/jobs/1",
            "https://acme.evil.teamtailor.com/jobs/1",
            "https://www.na.teamtailor.com/jobs/1",
            "https://a.b.recruitee.com/o/x",
            "https://www.teamtailor.com/jobs/1",
            "https://jobs.ashbyhq.com.evil.example/acme/1",
        ] {
            assert_eq!(resolve(url, None).unwrap_err(), "ats_unsupported", "{url}");
        }
    }
}
