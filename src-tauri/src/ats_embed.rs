//! B787: an employer's own page that carries a board's form. The board is told
//! by what the page holds, never by the host name. Either the page names the
//! vacancy on the board's own host — the window then opens that — or the board
//! serves the whole site on the employer's domain, which the domain's addresses
//! prove. Nothing about the candidate is in these requests.

use crate::ats_target::{resolve, AtsTarget};
use std::net::IpAddr;
use std::time::Duration;
use tauri::Url;

const WAIT: Duration = Duration::from_secs(15);
const MAX_BYTES: usize = 4 * 1024 * 1024;
const MAX_REDIRECTS: usize = 5;
/// Where each board that serves whole sites takes custom domains in.
const SELF_HOSTED: &[(&str, &str, &str)] = &[
    ("teamtailor", "teamtailor-cdn.com", "ext.teamtailor.com"),
    ("recruitee", "recruiteecdn.com", "secure.recruitee.com"),
];
const ATTRIBUTES: &[&str] = &["src", "href", "action"];

/// The addresses a page's tags point to.
fn references(html: &str) -> Vec<String> {
    let lower = html.to_ascii_lowercase();
    ATTRIBUTES
        .iter()
        .flat_map(|name| {
            lower
                .match_indices(&format!("{name}="))
                .filter_map(|(at, found)| quoted(&html[at + found.len()..]))
                .collect::<Vec<_>>()
        })
        .collect()
}

fn quoted(rest: &str) -> Option<String> {
    let quote = rest.chars().next().filter(|c| *c == '"' || *c == '\'')?;
    let value = rest[1..].split(quote).next()?.replace("&amp;", "&");
    match value.strip_prefix("//") {
        Some(address) => Some(format!("https://{address}")),
        None => Some(value),
    }
}

fn query(url: &Url, name: &str) -> Option<String> {
    url.query_pairs()
        .find(|(key, _)| key == name)
        .map(|(_, value)| value.into_owned())
}

fn parts(url: &Url) -> Vec<&str> {
    url.path()
        .split('/')
        .filter(|part| !part.is_empty())
        .collect()
}

/// The only value of a list; `None` for none and for two different ones.
fn single<T: PartialEq>(values: impl Iterator<Item = T>) -> Option<T> {
    let mut found = None;
    for value in values {
        match &found {
            None => found = Some(value),
            Some(held) if *held == value => {}
            Some(_) => return None,
        }
    }
    found
}

fn greenhouse_board(url: &Url) -> Option<(bool, String)> {
    let host = url.host_str()?;
    let eu = host.ends_with(".eu.greenhouse.io");
    let known = matches!(
        host,
        "boards.greenhouse.io"
            | "job-boards.greenhouse.io"
            | "boards.eu.greenhouse.io"
            | "job-boards.eu.greenhouse.io"
    );
    let embed = matches!(
        parts(url).as_slice(),
        ["embed", "job_board", "js"] | ["embed", "job_board"] | ["embed", "job_app"]
    );
    (known && embed)
        .then(|| query(url, "for"))
        .flatten()
        .map(|board| (eu, board))
}

fn ashby_company(url: &Url) -> Option<String> {
    let company = match parts(url).as_slice() {
        [company, "embed"] => (*company).to_string(),
        [company, _, ..] => (*company).to_string(),
        _ => return None,
    };
    (url.host_str() == Some("jobs.ashbyhq.com")).then_some(company)
}

/// Names one vacancy of a board: its form's address, or — for the two boards
/// whose form address needs a lookup — the posting's own path.
fn vacancy_key(url: &Url) -> Option<String> {
    let segments = parts(url);
    let needs_lookup = match url.host_str()? {
        "jobs.smartrecruiters.com" => matches!(
            segments.as_slice(),
            [_, slug] if slug.split('-').next().is_some_and(|id| {
                id.len() >= 6 && id.bytes().all(|byte| byte.is_ascii_digit())
            })
        ),
        "apply.workable.com" => matches!(segments.as_slice(), ["j", _] | ["j", _, "apply"]),
        _ => false,
    };
    if needs_lookup {
        return Some(format!("{}{}", url.host_str()?, url.path()));
    }
    resolve(url.as_str(), None)
        .ok()
        .map(|target| target.entry_url)
}

/// The vacancy this page names on a board's own host. A page whose address
/// carries the job's number names it by that number only; any other page must
/// point to exactly one vacancy.
fn vendor_address(page: &Url, references: &[String]) -> Option<String> {
    let links: Vec<Url> = references
        .iter()
        .filter_map(|value| Url::parse(value).ok())
        .filter(|url| url.scheme() == "https")
        .collect();
    if let Some(job) = query(page, "gh_jid") {
        let (eu, board) = single(links.iter().filter_map(greenhouse_board))?;
        let host = if eu {
            "job-boards.eu.greenhouse.io"
        } else {
            "job-boards.greenhouse.io"
        };
        let mut address = Url::parse(&format!("https://{host}/embed/job_app")).ok()?;
        address
            .query_pairs_mut()
            .append_pair("for", &board)
            .append_pair("token", &job);
        return Some(address.into());
    }
    if let Some(job) = query(page, "ashby_jid") {
        let company = single(links.iter().filter_map(ashby_company))?;
        return Some(format!("https://jobs.ashbyhq.com/{company}/{job}"));
    }
    let mut vacancies = links
        .iter()
        .filter_map(|url| vacancy_key(url).map(|key| (key, url)));
    let (first, url) = vacancies.next()?;
    vacancies
        .all(|(key, _)| key == first)
        .then(|| url.to_string())
}

/// The board the page's own assets come from, among those that serve whole
/// sites, with the name its custom domains point to.
fn self_hosted_mark(references: &[String]) -> Option<(&'static str, &'static str)> {
    let hosts: Vec<String> = references
        .iter()
        .filter_map(|value| Url::parse(value).ok())
        .filter_map(|url| url.host_str().map(str::to_string))
        .collect();
    let served = |assets: &str| {
        hosts.iter().any(|host| {
            host.strip_suffix(assets)
                .is_some_and(|rest| rest.ends_with('.'))
        })
    };
    single(
        SELF_HOSTED
            .iter()
            .filter(|(_, assets, _)| served(assets))
            .map(|(adapter, _, ingress)| (*adapter, *ingress)),
    )
}

/// Every address of the domain is one of the board's own.
fn served_by(domain: &[IpAddr], board: &[IpAddr]) -> bool {
    !domain.is_empty() && domain.iter().all(|address| board.contains(address))
}

/// A public site by name: no IP literal, no local name, no other scheme.
fn fetchable(url: &Url) -> bool {
    url.scheme() == "https"
        && url.username().is_empty()
        && url.password().is_none()
        && url.port_or_known_default() == Some(443)
        && url.domain().is_some_and(|name| {
            name.contains('.') && !name.ends_with(".local") && !name.ends_with(".localhost")
        })
}

async fn addresses(host: &str) -> Vec<IpAddr> {
    tokio::net::lookup_host((host, 443))
        .await
        .map(|found| found.map(|address| address.ip()).collect())
        .unwrap_or_default()
}

fn client(redirects: reqwest::redirect::Policy) -> Option<reqwest::Client> {
    reqwest::Client::builder()
        .timeout(WAIT)
        .redirect(redirects)
        .user_agent(concat!("openqareer/", env!("CARGO_PKG_VERSION")))
        .build()
        .ok()
}

/// The page and the address it ended on.
async fn read_page(url: &Url) -> Option<(Url, String)> {
    let follow = reqwest::redirect::Policy::custom(|attempt| {
        let allowed = attempt.previous().len() <= MAX_REDIRECTS && fetchable(attempt.url());
        if allowed {
            attempt.follow()
        } else {
            attempt.stop()
        }
    });
    let mut answer = client(follow)?
        .get(url.clone())
        .send()
        .await
        .ok()
        .filter(|answer| answer.status().is_success())?;
    let end = answer.url().clone();
    let mut body = Vec::new();
    while let Some(chunk) = answer.chunk().await.ok()? {
        body.extend_from_slice(&chunk);
        if body.len() > MAX_BYTES {
            return None;
        }
    }
    Some((end, String::from_utf8_lossy(&body).into_owned()))
}

/// Where the board's own form address sends the visitor, when that is off the
/// board's hosts: the employer's site.
async fn moved_to(target: &AtsTarget) -> Option<String> {
    let entry = Url::parse(&target.entry_url).ok()?;
    let answer = client(reqwest::redirect::Policy::none())?
        .get(entry.clone())
        .send()
        .await
        .ok()
        .filter(|answer| answer.status().is_redirection())?;
    let location = answer.headers().get("location")?.to_str().ok()?;
    let next = entry.join(location).ok()?;
    let host = next.host_str()?;
    let off = !target.hosts.iter().any(|known| known == host);
    off.then(|| next.to_string())
}

enum OnBoard {
    Form(AtsTarget),
    /// The board sends this vacancy to the employer's own domain.
    Moved(String),
}

/// An address on a board's own host, or one `resolve` already understands.
async fn on_board(url: &str, board: Option<&str>) -> Result<OnBoard, String> {
    let url = crate::ats_workable::form_address(url).await?;
    let url = crate::ats_smartrecruiters::form_address(&url).await?;
    let target = resolve(&url, board)?;
    let may_move = matches!(target.adapter, "greenhouse" | "teamtailor" | "recruitee");
    let moved = if may_move {
        moved_to(&target).await
    } else {
        None
    };
    Ok(match moved {
        None => OnBoard::Form(target),
        // Greenhouse keeps the same form for framing on its own host.
        Some(next) => match crate::ats_target::greenhouse_embed(&target) {
            Some(embed) => OnBoard::Form(embed),
            None => OnBoard::Moved(next),
        },
    })
}

async fn board_form(url: &str, board: Option<&str>) -> Option<AtsTarget> {
    match on_board(url, board).await.ok()? {
        OnBoard::Form(target) => Some(target),
        OnBoard::Moved(_) => None,
    }
}

/// The form of a vacancy shown on the employer's own domain.
async fn on_page(url: &str, board: Option<&str>) -> Option<AtsTarget> {
    let asked = Url::parse(url).ok().filter(fetchable)?;
    let (mut page, html) = read_page(&asked).await?;
    if resolve(page.as_str(), board).is_ok() {
        return board_form(page.as_str(), board).await;
    }
    let found = references(&html);
    if let Some((adapter, ingress)) = self_hosted_mark(&found) {
        let form = crate::ats_boards::self_hosted(adapter, &page);
        let host = page.host_str()?.to_string();
        if form.is_some() && served_by(&addresses(&host).await, &addresses(ingress).await) {
            return form;
        }
    }
    // A redirect may drop the job's number the vacancy address carried.
    if page.query().is_none() {
        page.set_query(asked.query());
    }
    board_form(&vendor_address(&page, &found)?, board).await
}

/// The form a vacancy address leads to, on whichever domain it is shown.
pub async fn target(url: &str, board: Option<&str>) -> Result<AtsTarget, String> {
    let (address, refusal) = match on_board(url, board).await {
        Ok(OnBoard::Form(target)) => return Ok(target),
        Ok(OnBoard::Moved(next)) => (next, "ats_unsupported".to_string()),
        Err(reason) if reason == "ats_unsupported" || reason == "ats_board_unknown" => {
            (url.to_string(), reason)
        }
        Err(reason) => return Err(reason),
    };
    on_page(&address, board).await.ok_or(refusal)
}

#[cfg(test)]
mod tests {
    use super::*;

    const JOB: &str = "fca52e03-9e9d-4dcd-bda8-c27dbdd0e0a4";

    fn page(url: &str) -> Url {
        Url::parse(url).unwrap()
    }

    fn found(url: &str, html: &str) -> Option<String> {
        vendor_address(&page(url), &references(html))
    }

    #[test]
    fn the_tags_of_a_page_give_their_addresses() {
        let html = r#"<SCRIPT SRC="https://a.example/x.js?for=b&amp;c=1"></script>
            <a href='//cdn.example/y'>y</a><form action="/apply"></form>
            <a data-note=href>no</a>"#;
        assert_eq!(
            references(html),
            [
                "https://a.example/x.js?for=b&c=1",
                "https://cdn.example/y",
                "/apply"
            ]
        );
    }

    #[test]
    fn a_greenhouse_embed_with_the_job_number_names_the_form_on_greenhouse() {
        let html = r#"<div id="grnhse_app"></div>
            <script src="https://boards.greenhouse.io/embed/job_board/js?for=datadog"></script>
            <a href="https://jobs.lever.co/other/fca52e03-9e9d-4dcd-bda8-c27dbdd0e0a4">x</a>"#;
        assert_eq!(
            found(
                "https://careers.example.com/detail/8238457/?gh_jid=8238457",
                html
            )
            .as_deref(),
            Some("https://job-boards.greenhouse.io/embed/job_app?for=datadog&token=8238457")
        );
        let eu =
            r#"<iframe src="https://job-boards.eu.greenhouse.io/embed/job_app?for=acme&token=5">"#;
        assert_eq!(
            found("https://acme.example/?gh_jid=5", eu).as_deref(),
            Some("https://job-boards.eu.greenhouse.io/embed/job_app?for=acme&token=5")
        );
        let two = r#"<script src="https://boards.greenhouse.io/embed/job_board/js?for=a"></script>
            <script src="https://boards.greenhouse.io/embed/job_board/js?for=b"></script>"#;
        assert_eq!(found("https://acme.example/?gh_jid=5", two), None);
        // The page names the job by number: another board's link is not it.
        let other = format!(r#"<a href="https://jobs.lever.co/acme/{JOB}">x</a>"#);
        assert_eq!(found("https://acme.example/?gh_jid=5", &other), None);
    }

    #[test]
    fn an_ashby_embed_takes_the_job_from_the_page_address() {
        let html = r#"<script src="https://jobs.ashbyhq.com/acme/embed?version=2"></script>"#;
        assert_eq!(
            found(
                &format!("https://acme.example/careers?ashby_jid={JOB}"),
                html
            ),
            Some(format!("https://jobs.ashbyhq.com/acme/{JOB}"))
        );
    }

    #[test]
    fn a_page_with_one_vacancy_of_a_board_points_to_it() {
        let cases = [
            format!("https://jobs.lever.co/acme/{JOB}/apply"),
            format!("https://jobs.ashbyhq.com/acme/{JOB}"),
            "https://apply.workable.com/acme/j/81B4E894EB/apply".to_string(),
            "https://apply.workable.com/j/81B4E894EB".to_string(),
            "https://jobs.smartrecruiters.com/Acme/744000163561569-engineer".to_string(),
            "https://acme.bamboohr.com/careers/133".to_string(),
            "https://acme.breezy.hr/p/3b2baa070de8-engineer".to_string(),
            "https://acme.recruitee.com/o/engineer-3/c/new".to_string(),
            "https://acme.teamtailor.com/jobs/877-tech".to_string(),
            "https://acme.pinpointhq.com/en/postings/fca52e03-9e9d-4dcd-bda8-c27dbdd0e0a4"
                .to_string(),
            "https://job-boards.greenhouse.io/embed/job_app?for=acme&token=7".to_string(),
        ];
        for link in cases {
            // The same vacancy linked twice is still one.
            let html = format!(
                r#"<a href="{link}">Apply</a><a href="{link}">Apply</a>
                <a href="https://jobs.lever.co/acme">All jobs</a>
                <link href="https://fonts.example/a.css">"#
            );
            assert_eq!(
                found("https://acme.example/careers/role", &html),
                Some(link)
            );
        }
    }

    #[test]
    fn two_vacancies_or_a_lookalike_host_point_nowhere() {
        let two = format!(
            r#"<a href="https://jobs.lever.co/acme/{JOB}">a</a>
            <a href="https://acme.breezy.hr/p/3b2baa070de8-x">b</a>"#
        );
        assert_eq!(found("https://acme.example/jobs", &two), None);
        for link in [
            format!("https://jobs.lever.co.evil.example/acme/{JOB}"),
            format!("http://jobs.lever.co/acme/{JOB}"),
            format!("https://evil.example/?u=https://jobs.lever.co/acme/{JOB}"),
            format!("/acme/{JOB}"),
        ] {
            let html = format!(r#"<a href="{link}">Apply</a>"#);
            assert_eq!(found("https://acme.example/jobs", &html), None, "{link}");
        }
    }

    #[test]
    fn a_board_that_serves_the_whole_site_is_told_by_its_assets() {
        let teamtailor = references(
            r#"<link href="https://assets-aws.teamtailor-cdn.com/assets/a.css">
            <a href="https://www.teamtailor.com/?utm_campaign=poweredby">x</a>"#,
        );
        assert_eq!(
            self_hosted_mark(&teamtailor),
            Some(("teamtailor", "ext.teamtailor.com"))
        );
        let recruitee =
            references(r#"<img src="https://careers.recruiteecdn.com/image/upload/a.png">"#);
        assert_eq!(
            self_hosted_mark(&recruitee),
            Some(("recruitee", "secure.recruitee.com"))
        );
        for html in [
            r#"<img src="https://teamtailor-cdn.com.evil.example/a.png">"#,
            r#"<img src="https://eviltteamtailor-cdn.com/a.png">"#,
            r#"<a href="https://www.teamtailor.com/">x</a>"#,
        ] {
            assert_eq!(self_hosted_mark(&references(html)), None, "{html}");
        }
    }

    #[test]
    fn a_domain_is_the_boards_only_when_all_its_addresses_are() {
        let ip = |value: &str| value.parse::<IpAddr>().unwrap();
        let board = [ip("151.101.1.242"), ip("151.101.65.242")];
        assert!(served_by(&[ip("151.101.65.242")], &board));
        assert!(!served_by(
            &[ip("151.101.65.242"), ip("203.0.113.7")],
            &board
        ));
        assert!(!served_by(&[], &board));
        assert!(!served_by(&[ip("151.101.65.242")], &[]));
    }

    #[test]
    fn only_a_public_site_is_read() {
        assert!(fetchable(&page("https://careers.example.com/jobs/1")));
        for url in [
            "http://careers.example.com/",
            "https://localhost/",
            "https://127.0.0.1/",
            "https://[::1]/",
            "https://router.local/",
            "https://user@careers.example.com/",
            "https://careers.example.com:8443/",
        ] {
            assert!(!fetchable(&page(url)), "{url}");
        }
    }

    /// Live check, run by hand: `cargo test --bins live_ -- --ignored --nocapture`.
    #[tokio::test]
    #[ignore = "needs the network"]
    async fn live_forms_on_employer_domains() {
        for (url, board) in std::env::var("ATS_LIVE")
            .unwrap_or_default()
            .split_whitespace()
            .map(|item| match item.split_once('|') {
                Some((url, board)) => (url, Some(board)),
                None => (item, None),
            })
        {
            match target(url, board).await {
                Ok(form) => println!("{url}\n    {} {}", form.adapter, form.entry_url),
                Err(reason) => println!("{url}\n    {reason}"),
            }
        }
    }
}
