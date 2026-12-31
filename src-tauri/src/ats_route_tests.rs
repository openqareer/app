use super::*;

fn on(domains: &[&str], hosts: &[&str]) -> Bootstrap {
    Bootstrap::On {
        config: crate::tunnel_manager::tests_config(),
        domains: domains.iter().map(|d| d.to_string()).collect(),
        hosts: hosts.iter().map(|h| h.to_string()).collect(),
    }
}

#[test]
fn a_listed_platform_goes_through_the_tunnel() {
    let route = on(&["lever.co"], &[]);
    for host in ["lever.co", "jobs.lever.co"] {
        assert_eq!(decide(host, &route, true), Ok(true), "{host}");
    }
}

#[test]
fn an_employer_s_own_site_and_a_switched_off_platform_go_direct() {
    let route = on(&["lever.co"], &[]);
    for host in ["careers.example.com", "notlever.co", "jobs.ashbyhq.com"] {
        assert_eq!(decide(host, &route, true), Ok(false), "{host}");
    }
    assert_eq!(decide("jobs.lever.co", &Bootstrap::Off, true), Ok(false));
    // A Mac older than 14 cannot give a window its own proxy.
    assert_eq!(decide("jobs.lever.co", &route, false), Ok(false));
}

#[test]
fn a_listed_platform_is_never_opened_directly_when_the_route_is_unknown() {
    assert!(decide("jobs.lever.co", &Bootstrap::Unavailable, true).is_err());
    assert_eq!(
        decide("careers.example.com", &Bootstrap::Unavailable, true),
        Ok(false)
    );
}

#[test]
fn every_platform_with_an_open_form_is_in_the_shared_list() {
    for host in [
        "boards.greenhouse.io",
        "jobs.ashbyhq.com",
        "jobs.lever.co",
        "apply.workable.com",
        "jobs.smartrecruiters.com",
        "recruiting.paylocity.com",
        "jobs.dayforcehcm.com",
        "www.careers-page.com",
        "acme.recruitee.com",
        "acme.teamtailor.com",
        "acme.pinpointhq.com",
        "acme.bamboohr.com",
        "acme.breezy.hr",
        "acme.applytojob.com",
        "acme.zohorecruit.eu",
        "acme.jobs.personio.de",
    ] {
        assert!(listed(host), "{host}");
    }
    assert!(!listed("hh.ru") && !listed("www.linkedin.com") && !listed("openqareer.com"));
}

#[test]
fn the_window_s_whole_traffic_goes_to_the_forms_proxy() {
    let config = client_config(&crate::tunnel_manager::tests_config()).expect("config");
    assert_eq!(config["inbounds"][0]["type"], "http");
    assert_eq!(config["outbounds"][2]["server_port"], REMOTE_PORT);
    assert_eq!(config["outbounds"][2]["detour"], "ssh-out");
    assert_eq!(config["route"]["final"], "block-out");
}

// Names outside the list are refused here too, so that the journal can say which one.
#[test]
fn a_name_outside_the_list_is_refused_on_the_computer_and_named() {
    let mut access = crate::tunnel_manager::tests_config();
    access.allow_domains = vec!["lever.co".into()];
    access.allow_hosts = vec!["www.google.com".into()];
    let config = client_config(&access).expect("config");
    let rule = &config["route"]["rules"][0];
    assert_eq!(
        rule["domain"],
        serde_json::json!(["lever.co", "www.google.com"])
    );
    assert_eq!(rule["domain_suffix"], serde_json::json!([".lever.co"]));
    assert_eq!(rule["outbound"], "forms-out");

    let line = "+0300 ERROR [1 0ms] connection: open connection to files.example-cdn.com:443 using outbound/block[block-out]: operation not permitted";
    assert_eq!(blocked_host(line).as_deref(), Some("files_example-cdn_com"));
    assert_eq!(
        blocked_host("connection to a.com:443 using outbound/direct[x]"),
        None
    );
}

// Redirects and lookups of one open may reach a platform the first address did not name.
#[test]
fn an_app_request_to_a_platform_never_slips_past_a_tunnel_that_is_not_up() {
    let route = on(&["lever.co"], &[]);
    assert_eq!(path("jobs.lever.co", &route, true), Path::Tunnel);
    assert_eq!(path("jobs.lever.co", &route, false), Path::Refused);
    assert_eq!(
        path("jobs.lever.co", &Bootstrap::Unavailable, false),
        Path::Refused
    );
    assert_eq!(path("careers.example.com", &route, false), Path::Direct);
    assert_eq!(path("jobs.lever.co", &Bootstrap::Off, false), Path::Direct);
}

#[test]
fn a_name_written_with_the_closing_dot_is_the_same_platform() {
    assert!(listed("jobs.lever.co."));
}
