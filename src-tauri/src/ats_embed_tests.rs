use super::*;

const JOB: &str = "fca52e03-9e9d-4dcd-bda8-c27dbdd0e0a4";

fn page(url: &str) -> Url {
    Url::parse(url).unwrap()
}

fn found(url: &str, html: &str) -> Option<String> {
    vendor_address(&page(url), &page(url), &references(html))
}

#[test]
fn the_tags_of_a_page_give_their_addresses() {
    let html = r#"<SCRIPT SRC="https://a.example/x.js?for=b&amp;c=1"></script>
        <a class="x" href='//cdn.example/y'>y</a><form action="/apply"></form>
        <a data-note=href>no</a>"#;
    let seen: Vec<(String, String)> = references(html)
        .into_iter()
        .map(|found| (found.tag, found.address))
        .collect();
    let expected = [
        ("script", "https://a.example/x.js?for=b&c=1"),
        ("a", "https://cdn.example/y"),
        ("form", "/apply"),
    ]
    .map(|(tag, address)| (tag.to_string(), address.to_string()));
    assert_eq!(seen, expected);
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
    let eu = r#"<iframe src="https://job-boards.eu.greenhouse.io/embed/job_app?for=acme&token=5">"#;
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

const UUID_LINKS: [&str; 2] = [
    "https://jobs.lever.co/acme/fca52e03-9e9d-4dcd-bda8-c27dbdd0e0a4/apply",
    "https://acme.pinpointhq.com/en/postings/fca52e03-9e9d-4dcd-bda8-c27dbdd0e0a4",
];

/// Vendor links of each shape with the id a page address would carry.
fn linked() -> Vec<(String, &'static str)> {
    [
        (UUID_LINKS[0], JOB),
        (UUID_LINKS[1], JOB),
        (
            "https://apply.workable.com/acme/j/81B4E894EB/apply",
            "81B4E894EB",
        ),
        ("https://apply.workable.com/j/81B4E894EB", "81B4E894EB"),
        (
            "https://jobs.smartrecruiters.com/Acme/744000163561569-engineer",
            "744000163561569",
        ),
        ("https://acme.bamboohr.com/careers/13345", "13345"),
        (
            "https://acme.breezy.hr/p/3b2baa070de8-engineer",
            "3b2baa070de8",
        ),
        (
            "https://acme.recruitee.com/o/engineer-3/c/new",
            "engineer-3",
        ),
        ("https://acme.teamtailor.com/jobs/877123-tech", "877123"),
        (
            "https://job-boards.greenhouse.io/embed/job_app?for=acme&token=7654321",
            "7654321",
        ),
    ]
    .map(|(link, id)| (link.to_string(), id))
    .to_vec()
}

#[test]
fn a_link_to_the_vacancy_the_page_names_by_its_id_is_followed() {
    for (link, id) in linked() {
        // Another job linked beside it does not count: its id is not the page's.
        let html = format!(
            r#"<a href="{link}">Apply</a><a href="{link}">Apply</a>
            <a href="https://jobs.lever.co/other/11111111-1111-1111-1111-111111111111">x</a>"#
        );
        let at = format!("https://acme.example/careers/{id}");
        assert_eq!(found(&at, &html), Some(link.clone()), "{link}");
        // The same page under an address that does not name the job.
        assert_eq!(
            found("https://acme.example/careers/role", &html),
            None,
            "{link}"
        );
    }
}

#[test]
fn a_framed_form_is_followed_only_on_the_page_that_was_asked_for() {
    let link = UUID_LINKS[0];
    let html = format!(r#"<iframe src="{link}"></iframe>"#);
    let asked = page("https://acme.example/careers/role");
    let refs = references(&html);
    assert_eq!(
        vendor_address(&asked, &asked, &refs),
        Some(link.to_string())
    );
    // Closed jobs often land on a page that features another one.
    let moved = page("https://acme.example/careers/other-role");
    assert_eq!(vendor_address(&asked, &moved, &refs), None);
    let two = format!(
        r#"<iframe src="{link}"></iframe><iframe src="https://acme.breezy.hr/p/3b2baa070de8-x"></iframe>"#
    );
    assert_eq!(found("https://acme.example/careers/role", &two), None);
}

#[test]
fn a_word_of_the_page_address_does_not_name_another_job() {
    let related = r#"<a href="https://acme.recruitee.com/o/sales-manager">Also open</a>"#;
    for at in [
        "https://acme.example/careers/senior-sales-manager",
        "https://acme.example/careers/sales-manager-emea",
    ] {
        assert_eq!(found(at, related), None, "{at}");
    }
    for at in [
        "https://acme.example/careers/sales-manager",
        "https://acme.example/careers?job=sales-manager",
    ] {
        assert!(found(at, related).is_some(), "{at}");
    }
    // A serial number stands beside the job's title.
    let numbered = r#"<a href="https://jobs.smartrecruiters.com/A/744000163561569-x">a</a>"#;
    assert!(found("https://acme.example/c/744000163561569-sales", numbered).is_some());
}

#[test]
fn another_site_with_the_same_path_is_another_page() {
    let html = format!(r#"<iframe src="{}"></iframe>"#, UUID_LINKS[0]);
    let asked = page("https://acme.example/careers/role");
    let refs = references(&html);
    let at = |url: &str| vendor_address(&asked, &page(url), &refs);
    assert!(at("https://www.acme.example/careers/role/").is_some());
    assert!(at("https://other.example/careers/role").is_none());
}

#[test]
fn a_page_of_endless_attributes_is_read_in_bounded_work() {
    let html = format!(
        "{}<a href=\"https://a.example/\">",
        "src=\"x\" ".repeat(200_000)
    );
    assert!(references(&html).len() <= MAX_REFERENCES * ATTRIBUTES.len());
}

#[test]
fn a_lookalike_host_or_a_partial_id_points_nowhere() {
    for link in [
        format!("https://jobs.lever.co.evil.example/acme/{JOB}"),
        format!("http://jobs.lever.co/acme/{JOB}"),
        format!("https://evil.example/?u=https://jobs.lever.co/acme/{JOB}"),
        format!("/acme/{JOB}"),
    ] {
        let html = format!(r#"<iframe src="{link}"></iframe>"#);
        assert_eq!(found("https://acme.example/jobs", &html), None, "{link}");
    }
    let html = r#"<a href="https://acme.bamboohr.com/careers/13345">Apply</a>"#;
    assert_eq!(found("https://acme.example/careers/133456", html), None);
    let short = r#"<a href="https://acme.bamboohr.com/careers/90">Apply</a>"#;
    assert_eq!(found("https://acme.example/careers/90", short), None);
}

#[test]
fn a_board_that_serves_the_whole_site_is_told_by_its_assets() {
    let teamtailor = references(
        r#"<link href="https://assets-aws.teamtailor-cdn.com/assets/a.css">
        <a href="https://www.teamtailor.com/?utm_campaign=poweredby">x</a>"#,
    );
    assert_eq!(self_hosted_mark(&teamtailor), Some("teamtailor"));
    let recruitee =
        references(r#"<img src="https://careers.recruiteecdn.com/image/upload/a.png">"#);
    assert_eq!(self_hosted_mark(&recruitee), Some("recruitee"));
    for html in [
        r#"<img src="https://teamtailor-cdn.com.evil.example/a.png">"#,
        r#"<img src="https://eviltteamtailor-cdn.com/a.png">"#,
        r#"<a href="https://www.teamtailor.com/">x</a>"#,
    ] {
        assert_eq!(self_hosted_mark(&references(html)), None, "{html}");
    }
}

#[test]
fn a_board_redirect_gives_the_company_domain_only_with_the_same_path() {
    let tenant = resolve("https://acme.teamtailor.com/jobs/877-tech", None).unwrap();
    let form = employer_form(
        &tenant,
        "https://careers.acme.example/jobs/877-tech/applications/new",
    )
    .unwrap();
    assert_eq!(form.hosts, ["careers.acme.example"]);
    for next in [
        "https://careers.acme.example/",
        "https://careers.acme.example/jobs/878-x/applications/new",
        "http://careers.acme.example/jobs/877-tech/applications/new",
        "https://127.0.0.1/jobs/877-tech/applications/new",
    ] {
        assert!(employer_form(&tenant, next).is_none(), "{next}");
    }
}

#[test]
fn a_site_built_by_a_board_takes_its_adapter_on_any_domain() {
    let refs = references(r#"<link href="https://assets.teamtailor-cdn.com/a.css">"#);
    let asked = page("https://careers.acme.example/jobs/877123-tech");
    let form = served_site(&asked, &asked, &refs).unwrap();
    assert_eq!(form.adapter, "teamtailor");
    assert_eq!(form.hosts, ["careers.acme.example"]);
    let closed = page("https://careers.acme.example/jobs");
    assert!(served_site(&asked, &closed, &refs).is_none());
}

#[test]
fn a_page_that_led_elsewhere_is_not_this_vacancy() {
    let asked = page("https://acme.example/careers/role-7");
    for ended in [
        "https://www.acme.example/careers/role-7/",
        "https://jobs.acme.example/careers/role-7",
        "https://acme.example/careers/role-7/apply",
    ] {
        assert!(same_vacancy_page(&asked, &page(ended)), "{ended}");
    }
    for ended in [
        "https://acme.example/careers",
        "https://acme.example/",
        "https://acme.example/careers/role-70",
        // Sites guess a near slug for a job that is gone.
        "https://acme.example/careers/role-7-senior",
        "https://acme.example/careers/other",
    ] {
        assert!(!same_vacancy_page(&asked, &page(ended)), "{ended}");
    }
}

#[test]
fn a_title_added_to_a_job_number_is_the_same_vacancy() {
    let asked = page("https://acme.example/jobs/877123");
    assert!(same_vacancy_page(
        &asked,
        &page("https://acme.example/jobs/877123-tech-lead")
    ));
    let worded = page("https://acme.example/jobs/sales");
    assert!(!same_vacancy_page(
        &worded,
        &page("https://acme.example/jobs/sales-manager")
    ));
}

#[test]
fn a_redirect_that_loses_the_vacancy_parameter_is_another_page() {
    let asked = page("https://acme.example/careers?job=5&utm_source=x");
    let kept = page("https://acme.example/careers?job=5");
    assert!(same_vacancy_page(&asked, &kept));
    for ended in [
        "https://acme.example/careers",
        "https://acme.example/careers?job=6",
    ] {
        assert!(!same_vacancy_page(&asked, &page(ended)), "{ended}");
    }
    let root = page("https://acme.example/");
    assert!(!same_vacancy_page(
        &root,
        &page("https://acme.example/careers")
    ));
}

#[test]
fn the_apply_link_under_the_vacancy_leads_to_its_form() {
    let at = page("https://acme.example/jobs/role-7");
    let link = |html: &str| apply_link(&at, &references(html)).map(String::from);
    let expected = Some("https://acme.example/jobs/role-7/apply".to_string());
    for html in [
        r#"<a href="../jobs/role-7/apply">Apply now</a><a href="/jobs/role-7/apply">Apply</a>"#,
        r#"<a href="https://acme.example/jobs/role-7/apply/">Apply</a>"#,
    ] {
        assert_eq!(
            link(html).map(|url| url.trim_end_matches('/').to_string()),
            expected
        );
    }
    for html in [
        r#"<a href="/jobs/role-8/apply">x</a>"#,
        r#"<a href="/apply">general application</a>"#,
        r#"<a href="https://other.example/jobs/role-7/apply">x</a>"#,
        r#"<a href="/jobs/role-7/share">x</a>"#,
        r#"<link href="/jobs/role-7/apply">"#,
    ] {
        assert_eq!(link(html), None, "{html}");
    }
}

#[test]
fn an_apply_link_that_drops_the_vacancy_is_not_followed() {
    for (at, link) in [
        ("https://acme.example/careers?job=5", "/careers/apply"),
        ("https://acme.example/?job=5", "/apply"),
        ("https://acme.example/", "/apply"),
    ] {
        let html = format!(r#"<a href="{link}">Apply</a>"#);
        assert_eq!(apply_link(&page(at), &references(&html)), None, "{at}");
    }
    let at = page("https://acme.example/careers?job=5&utm_source=x");
    let kept = references(r#"<a href="/careers/apply?job=5">Apply</a>"#);
    assert!(apply_link(&at, &kept).is_some());
}

#[test]
fn a_redirect_to_a_board_keeps_the_vacancy_or_is_not_followed() {
    let asked = page("https://acme.example/jobs/744000163561569-sales");
    assert!(keeps_vacancy(
        &asked,
        &page("https://jobs.smartrecruiters.com/Acme/744000163561569")
    ));
    for other in [
        "https://jobs.lever.co/acme/fca52e03-9e9d-4dcd-bda8-c27dbdd0e0a4",
        "https://acme.example/careers",
    ] {
        assert!(!keeps_vacancy(&asked, &page(other)), "{other}");
    }
    // A word of the path is not the vacancy, and the parameter that named it
    // must still be there.
    for (at, to) in [
        (
            "https://acme.example/company/careers?job=5",
            "https://x.bamboohr.com/careers/99",
        ),
        (
            "https://acme.example/jobs/12345?lang=de",
            "https://x.bamboohr.com/careers/12345",
        ),
    ] {
        assert!(!keeps_vacancy(&page(at), &page(to)), "{at}");
    }
    let closed = page("https://acme.example/jobs/7");
    assert!(!keeps_vacancy(
        &closed,
        &page("https://acme.breezy.hr/p/3b2baa070de8-x")
    ));
}

#[test]
fn only_a_public_site_is_read() {
    assert!(fetchable(&page("https://careers.example.com/jobs/1")));
    for url in [
        "http://careers.example.com/",
        "https://localhost/",
        "https://localhost./",
        "https://127.0.0.1/",
        "https://[::1]/",
        "https://router.local./",
        "https://router.lan/",
        "https://nas.home/",
        "https://wiki.internal/",
        "https://box.home.arpa/",
        "https://user@careers.example.com/",
        "https://careers.example.com:8443/",
    ] {
        assert!(!fetchable(&page(url)), "{url}");
    }
    for address in [
        "127.0.0.1",
        "10.0.0.2",
        "192.168.1.1",
        "169.254.1.1",
        "100.64.0.1",
        "::1",
        "fd00::1",
        "fe80::1",
        "::ffff:192.168.1.1",
    ] {
        assert!(!public(address.parse().unwrap()), "{address}");
    }
    for address in ["151.101.1.242", "2a04:4e42::1"] {
        assert!(public(address.parse().unwrap()), "{address}");
    }
}

/// B979: no address for the site's name says nothing of the vacancy.
#[tokio::test]
async fn a_site_whose_name_gives_no_address_did_not_open() {
    let found = target("https://careers.example.invalid/jobs/42", None).await;
    assert_eq!(found.err().as_deref(), Some("page_not_loaded"));
    let own = target("https://localhost/jobs/42", None).await;
    assert_eq!(own.err().as_deref(), Some("ats_unsupported"));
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

/// Answers every request with `head` and keeps what was asked.
fn answering(head: String) -> (Url, std::sync::Arc<std::sync::Mutex<Vec<String>>>) {
    use std::io::{Read, Write};
    let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
    let address = listener.local_addr().unwrap();
    let asked = std::sync::Arc::new(std::sync::Mutex::new(Vec::new()));
    let kept = asked.clone();
    std::thread::spawn(move || {
        for mut stream in listener.incoming().flatten() {
            let mut request = [0; 2048];
            let length = stream.read(&mut request).unwrap_or(0);
            let text = String::from_utf8_lossy(&request[..length]).to_lowercase();
            kept.lock().unwrap().push(text);
            let _ = stream.write_all(head.as_bytes());
        }
    });
    (Url::parse(&format!("http://{address}/")).unwrap(), asked)
}

fn marked(mark: &'static str) -> Option<reqwest::Client> {
    reqwest::Client::builder()
        .redirect(reqwest::redirect::Policy::none())
        .user_agent(mark)
        .build()
        .ok()
}

// B1011: a redirect may leave an employer's page for a platform that goes through the server.
#[tokio::test]
async fn every_address_of_a_redirect_takes_its_own_route() {
    let (platform, platform_asked) =
        answering("HTTP/1.1 200 OK\r\ncontent-length: 2\r\nconnection: close\r\n\r\nok".into());
    let (own, own_asked) = answering(format!(
        "HTTP/1.1 302 Found\r\nlocation: {platform}\r\ncontent-length: 0\r\nconnection: close\r\n\r\n"
    ));
    let route = |tunnel_up: bool| {
        let platform = platform.clone();
        move |at: &Url| {
            if at.port() != platform.port() {
                marked("direct")
            } else if tunnel_up {
                marked("tunnel")
            } else {
                None
            }
        }
    };
    let pass = |_: Url| async { None };

    let page = follow(&own, route(false), pass).await;
    assert!(matches!(page, Page::Unopened));
    assert!(platform_asked.lock().unwrap().is_empty());

    let page = follow(&own, route(true), pass).await;
    assert!(matches!(page, Page::Read(ref ended, ref body) if *ended == platform && body == "ok"));
    assert!(platform_asked.lock().unwrap()[0].contains("user-agent: tunnel"));
    assert!(own_asked.lock().unwrap()[1].contains("user-agent: direct"));
}
