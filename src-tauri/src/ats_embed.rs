//! B787: an employer's own page that carries a board's form. The board is told
//! by what the page holds, never by the host name. Either the page names the
//! vacancy on the board's own host — the window then opens that — or the board
//! serves the whole site on the employer's domain. A domain is opened only when
//! the board's own host sends this very vacancy to it: the page alone, or the
//! domain's addresses, would let any site take the candidate's data. Nothing
//! about the candidate is in these requests.

use crate::ats_target::{resolve, AtsTarget};
use std::net::IpAddr;
use std::time::Duration;
use tauri::Url;

const WAIT: Duration = Duration::from_secs(15);
const MAX_BYTES: usize = 4 * 1024 * 1024;
const MAX_REDIRECTS: usize = 5;
/// A page is scanned in bounded work whatever it holds.
const MAX_REFERENCES: usize = 4_000;
const TAG_REACH: usize = 2_048;
/// The boards that serve whole sites: where their pages' assets come from and
/// the domain their companies' own hosts are under.
const SELF_HOSTED: &[(&str, &str, &str)] = &[
    ("teamtailor", "teamtailor-cdn.com", "teamtailor.com"),
    ("recruitee", "recruiteecdn.com", "recruitee.com"),
];
const ATTRIBUTES: &[&str] = &["src", "href", "action"];
/// Shorter numbers stand in any address by chance.
const POSTING_ID_MIN: usize = 5;

/// An address a tag of the page points to, with that tag's name.
#[derive(Debug, PartialEq)]
struct Reference {
    tag: String,
    address: String,
}

fn references(html: &str) -> Vec<Reference> {
    let lower = html.to_ascii_lowercase();
    ATTRIBUTES
        .iter()
        .flat_map(|name| {
            lower
                .match_indices(&format!("{name}="))
                .filter_map(|(at, found)| {
                    let address = quoted(&html[at + found.len()..])?;
                    Some(Reference {
                        tag: tag_of(&lower[..at]),
                        address,
                    })
                })
                .take(MAX_REFERENCES)
                .collect::<Vec<_>>()
        })
        .collect()
}

fn tag_of(before: &str) -> String {
    let mut from = before.len().saturating_sub(TAG_REACH);
    while !before.is_char_boundary(from) {
        from += 1;
    }
    let near = &before[from..];
    let opened = near.rfind('<').map_or("", |at| &near[at + 1..]);
    opened
        .chars()
        .take_while(char::is_ascii_alphanumeric)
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

/// The number or code a board gives this vacancy, as its address spells it.
fn posting_id(url: &Url) -> Option<String> {
    if let Some(token) = query(url, "token") {
        return Some(token);
    }
    let segments = parts(url);
    let after = segments
        .iter()
        .position(|part| matches!(*part, "j" | "o" | "jobs" | "postings" | "p" | "careers"))
        .and_then(|at| segments.get(at + 1))
        .or_else(|| segments.get(1))?;
    let head = after.split('-').next().unwrap_or_default();
    let numbered = head.len() >= POSTING_ID_MIN && head.bytes().all(|byte| byte.is_ascii_digit());
    let breezy = head.len() == 12 && head.bytes().all(|byte| byte.is_ascii_hexdigit());
    let whole = !numbered && !(breezy && segments.first() == Some(&"p"));
    Some(if whole { *after } else { head }.to_ascii_lowercase())
}

/// A number or a uuid: it names one job wherever it stands in an address.
fn is_serial(id: &str) -> bool {
    let hex = id
        .bytes()
        .all(|byte| byte.is_ascii_hexdigit() || byte == b'-');
    let digits = id.bytes().filter(u8::is_ascii_digit).count();
    id.bytes().all(|byte| byte.is_ascii_digit()) || (hex && id.len() >= 12 && digits >= 4)
}

/// The page's own address carries this id. A serial may stand beside other
/// words; a name made of words must be a whole path segment or parameter, so
/// `sales-manager` is not found in `senior-sales-manager`.
fn carries(page: &Url, id: &str) -> bool {
    if id.len() < POSTING_ID_MIN {
        return false;
    }
    let whole = parts(page).iter().any(|part| part.eq_ignore_ascii_case(id))
        || page
            .query_pairs()
            .any(|(_, value)| value.eq_ignore_ascii_case(id));
    if whole || !is_serial(id) {
        return whole;
    }
    let address = page.as_str().to_ascii_lowercase();
    let edge = |c: Option<char>| !c.is_some_and(|c| c.is_ascii_alphanumeric());
    address.match_indices(id).any(|(at, _)| {
        edge(address[..at].chars().next_back()) && edge(address[at + id.len()..].chars().next())
    })
}

/// The one vacancy among these addresses.
fn one_vacancy<'a>(links: impl Iterator<Item = &'a Url>) -> Option<String> {
    let mut vacancies = links.filter_map(|url| vacancy_key(url).map(|key| (key, url)));
    let (first, url) = vacancies.next()?;
    vacancies
        .all(|(key, _)| key == first)
        .then(|| url.to_string())
}

/// The address did not lead elsewhere: only `www` and a trailing slash differ.
fn same_page(asked: &Url, ended: &Url) -> bool {
    let site = |url: &Url| {
        let host = url.host_str().unwrap_or_default();
        host.strip_prefix("www.").unwrap_or(host).to_string()
    };
    site(asked) == site(ended)
        && asked.path().trim_end_matches('/') == ended.path().trim_end_matches('/')
        && asked.query() == ended.query()
}

/// The vacancy this page names on a board's own host. It is the candidate's
/// vacancy only when something ties the two: the job's number in the page's
/// address, or a form of one vacancy framed in the very page that was asked
/// for. A lone link to some other job is never followed.
fn vendor_address(asked: &Url, ended: &Url, references: &[Reference]) -> Option<String> {
    let links: Vec<(&str, Url)> = references
        .iter()
        .filter_map(|found| Some((found.tag.as_str(), Url::parse(&found.address).ok()?)))
        .filter(|(_, url)| url.scheme() == "https")
        .collect();
    let all = || links.iter().map(|(_, url)| url);
    if let Some(job) = query(asked, "gh_jid") {
        let (eu, board) = single(all().filter_map(greenhouse_board))?;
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
    if let Some(job) = query(asked, "ashby_jid") {
        let company = single(all().filter_map(ashby_company))?;
        return Some(format!("https://jobs.ashbyhq.com/{company}/{job}"));
    }
    let named = |url: &&Url| posting_id(url).is_some_and(|id| carries(asked, &id));
    if all().filter(named).any(|url| vacancy_key(url).is_some()) {
        return one_vacancy(all().filter(named));
    }
    same_page(asked, ended)
        .then(|| {
            one_vacancy(
                links
                    .iter()
                    .filter(|(tag, _)| *tag == "iframe")
                    .map(|(_, url)| url),
            )
        })
        .flatten()
}

/// The board whose assets the page is built of, among those that serve whole
/// sites, with the domain its companies' hosts are under.
fn self_hosted_mark(references: &[Reference]) -> Option<(&'static str, &'static str)> {
    let hosts: Vec<String> = references
        .iter()
        .filter_map(|found| Url::parse(&found.address).ok())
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
            .map(|(adapter, _, domain)| (*adapter, *domain)),
    )
}

/// The company's own host on the board, from the name the server knows it by.
fn tenant_host(board: &str, domain: &str) -> Option<String> {
    let label = |part: &str| {
        !part.is_empty()
            && part.len() <= 63
            && part
                .bytes()
                .all(|byte| byte.is_ascii_alphanumeric() || byte == b'-')
    };
    let board = board.to_ascii_lowercase();
    match board.strip_suffix(&format!(".{domain}")) {
        Some(name) => name.split('.').all(label).then_some(board.clone()),
        None => label(&board).then(|| format!("{board}.{domain}")),
    }
}

/// `next` shows the same path on another host: the board moved the vacancy to
/// the company's own domain, not to its front page.
fn moved_as_is(path: &str, next: &Url) -> bool {
    fetchable(next) && next.path().trim_end_matches('/') == path.trim_end_matches('/')
}

/// The board's own redirect from a company's host to its domain, as a form.
fn employer_form(target: &AtsTarget, next: &str) -> Option<AtsTarget> {
    let entry = Url::parse(&target.entry_url).ok()?;
    let next = Url::parse(next)
        .ok()
        .filter(|next| moved_as_is(entry.path(), next))?;
    crate::ats_boards::self_hosted(target.adapter, &next)
}

/// A public site by name: no IP literal, no local name, no other scheme.
fn fetchable(url: &Url) -> bool {
    url.scheme() == "https"
        && url.username().is_empty()
        && url.password().is_none()
        && url.port_or_known_default() == Some(443)
        && url.domain().is_some_and(|name| {
            let name = name.trim_end_matches('.');
            name.contains('.') && !name.ends_with(".local") && !name.ends_with(".localhost")
        })
}

/// An address of the internet, not of the candidate's own machine or network.
fn public(address: IpAddr) -> bool {
    match address.to_canonical() {
        IpAddr::V4(ip) => {
            let shared = ip.octets()[0] == 100 && (64..128).contains(&ip.octets()[1]);
            !(ip.is_private()
                || ip.is_loopback()
                || ip.is_link_local()
                || ip.is_unspecified()
                || ip.is_broadcast()
                || shared)
        }
        IpAddr::V6(ip) => {
            let head = ip.segments()[0];
            !(ip.is_loopback()
                || ip.is_unspecified()
                || head & 0xfe00 == 0xfc00
                || head & 0xffc0 == 0xfe80)
        }
    }
}

async fn resolves_publicly(url: &Url) -> bool {
    let Some(host) = url.host_str() else {
        return false;
    };
    tokio::net::lookup_host((host, 443))
        .await
        .is_ok_and(|mut found| found.all(|address| public(address.ip())))
}

fn client(redirects: reqwest::redirect::Policy) -> Option<reqwest::Client> {
    reqwest::Client::builder()
        .timeout(WAIT)
        .redirect(redirects)
        .user_agent(concat!("openqareer/", env!("CARGO_PKG_VERSION")))
        .build()
        .ok()
}

async fn body_of(mut answer: reqwest::Response) -> Option<String> {
    let mut body = Vec::new();
    while let Some(chunk) = answer.chunk().await.ok()? {
        body.extend_from_slice(&chunk);
        if body.len() > MAX_BYTES {
            return None;
        }
    }
    Some(String::from_utf8_lossy(&body).into_owned())
}

/// The page and the address it ended on. Redirects are followed one at a time:
/// each address is checked before anything is asked of it.
async fn read_page(url: &Url) -> Option<(Url, String)> {
    let http = client(reqwest::redirect::Policy::none())?;
    let mut at = url.clone();
    for _ in 0..=MAX_REDIRECTS {
        if !fetchable(&at) || !resolves_publicly(&at).await {
            return None;
        }
        let answer = http.get(at.clone()).send().await.ok()?;
        if answer.status().is_redirection() {
            let next = answer.headers().get("location")?.to_str().ok()?;
            at = at.join(next).ok()?;
            continue;
        }
        if !answer.status().is_success() {
            return None;
        }
        return Some((at, body_of(answer).await?));
    }
    None
}

/// Where one address redirects to, without following it.
async fn redirect_of(url: &Url) -> Option<Url> {
    let answer = client(reqwest::redirect::Policy::none())?
        .get(url.clone())
        .send()
        .await
        .ok()
        .filter(|answer| answer.status().is_redirection())?;
    url.join(answer.headers().get("location")?.to_str().ok()?)
        .ok()
}

/// Where the board's own form address sends the visitor, when that is off the
/// board's hosts: the employer's site.
async fn moved_to(target: &AtsTarget) -> Option<String> {
    let next = redirect_of(&Url::parse(&target.entry_url).ok()?).await?;
    let host = next.host_str()?;
    let off = !target.hosts.iter().any(|known| known == host);
    off.then(|| next.to_string())
}

/// An address on a board's own host, or one `resolve` already understands.
async fn on_board(url: &str, board: Option<&str>) -> Result<AtsTarget, String> {
    let url = crate::ats_workable::form_address(url).await?;
    let url = crate::ats_smartrecruiters::form_address(&url).await?;
    let target = resolve(&url, board)?;
    let may_move = matches!(target.adapter, "greenhouse" | "teamtailor" | "recruitee");
    let moved = if may_move {
        moved_to(&target).await
    } else {
        None
    };
    match moved {
        None => Ok(target),
        // Greenhouse keeps the same form for framing on its own host.
        Some(next) => crate::ats_target::greenhouse_embed(&target)
            .or_else(|| employer_form(&target, &next))
            .ok_or_else(|| "ats_unsupported".to_string()),
    }
}

/// The page is the board's whole site, and the board itself sends the company's
/// host to this very address. The proof is about `asked`, so whatever the
/// domain redirects to cannot put another vacancy in its place.
async fn served_site(
    asked: &Url,
    references: &[Reference],
    board: Option<&str>,
) -> Option<AtsTarget> {
    let (adapter, domain) = self_hosted_mark(references)?;
    let form = crate::ats_boards::self_hosted(adapter, asked)?;
    let tenant = tenant_host(board?, domain)?;
    let mut own = Url::parse(&format!("https://{tenant}/")).ok()?;
    own.set_path(asked.path());
    let next = redirect_of(&own).await?;
    let named = next.host_str() == asked.host_str() && moved_as_is(asked.path(), &next);
    named.then_some(form)
}

/// The form of a vacancy shown on the employer's own domain.
async fn on_page(url: &str, board: Option<&str>) -> Option<AtsTarget> {
    let asked = Url::parse(url).ok().filter(fetchable)?;
    let (ended, html) = read_page(&asked).await?;
    let found = references(&html);
    if let Some(form) = served_site(&asked, &found, board).await {
        return Some(form);
    }
    on_board(&vendor_address(&asked, &ended, &found)?, board)
        .await
        .ok()
}

/// The form a vacancy address leads to, on whichever domain it is shown.
pub async fn target(url: &str, board: Option<&str>) -> Result<AtsTarget, String> {
    match on_board(url, board).await {
        Err(reason) if reason == "ats_unsupported" || reason == "ats_board_unknown" => {
            on_page(url, board).await.ok_or(reason)
        }
        found => found,
    }
}

#[cfg(test)]
#[path = "ats_embed_tests.rs"]
mod tests;
