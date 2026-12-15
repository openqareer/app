//! B787: a short Workable address (`/j/<job>`) does not name the company, and
//! the form lives under it. The board itself redirects to the full address;
//! only the job code is sent, nothing about the candidate.

use std::time::Duration;
use tauri::Url;

const HOST: &str = "apply.workable.com";
const WAIT: Duration = Duration::from_secs(15);

/// The path and job code of a short address; `None` for any other address.
fn short_job(url: &str) -> Option<(String, String)> {
    let parsed = Url::parse(url).ok()?;
    if parsed.scheme() != "https" || parsed.host_str() != Some(HOST) {
        return None;
    }
    let parts: Vec<&str> = parsed
        .path()
        .split('/')
        .filter(|part| !part.is_empty())
        .collect();
    let job = match parts.as_slice() {
        ["j", job] | ["j", job, "apply"] => *job,
        _ => return None,
    };
    let known =
        (6..=20).contains(&job.len()) && job.bytes().all(|byte| byte.is_ascii_alphanumeric());
    known.then(|| (parsed.path().to_string(), job.to_string()))
}

/// The redirect must lead to this very job under a company on the same host.
fn full_of(job: &str, location: &str) -> Option<String> {
    let base = Url::parse(&format!("https://{HOST}/")).ok()?;
    let next = base.join(location).ok()?;
    if next.scheme() != "https" || next.host_str() != Some(HOST) {
        return None;
    }
    let parts: Vec<&str> = next
        .path()
        .split('/')
        .filter(|part| !part.is_empty())
        .collect();
    let same =
        matches!(parts.as_slice(), [company, "j", found, ..] if *company != "j" && *found == job);
    same.then(|| format!("https://{HOST}{}", next.path()))
}

async fn redirect_of(path: &str) -> Option<String> {
    let client = reqwest::Client::builder()
        .timeout(WAIT)
        .redirect(reqwest::redirect::Policy::none())
        .build()
        .ok()?;
    let answer = client
        .get(format!("https://{HOST}{path}"))
        .send()
        .await
        .ok()
        .filter(|answer| answer.status().is_redirection())?;
    Some(answer.headers().get("location")?.to_str().ok()?.to_string())
}

/// The full address of a short one; any other address comes back as it is.
/// The result still goes through `ats_target::resolve`.
pub async fn form_address(url: &str) -> Result<String, String> {
    let Some((path, job)) = short_job(url) else {
        return Ok(url.to_string());
    };
    redirect_of(&path)
        .await
        .and_then(|location| full_of(&job, &location))
        .ok_or_else(|| "ats_posting_unavailable".to_string())
}

#[cfg(test)]
mod tests {
    use super::*;

    const JOB: &str = "A5B4E894EB";

    #[test]
    fn only_a_short_address_is_looked_up() {
        for path in [format!("/j/{JOB}"), format!("/j/{JOB}/apply/")] {
            let found = short_job(&format!("https://apply.workable.com{path}"));
            assert_eq!(found, Some((path, JOB.to_string())));
        }
        for url in [
            format!("http://apply.workable.com/j/{JOB}"),
            format!("https://apply.workable.com.evil.example/j/{JOB}"),
            format!("https://apply.workable.com/acme/j/{JOB}"),
            format!("https://apply.workable.com/j/{JOB}/other"),
            "https://apply.workable.com/j/..%2Fx".to_string(),
        ] {
            assert_eq!(short_job(&url), None, "{url}");
        }
    }

    #[test]
    fn a_redirect_elsewhere_or_to_another_job_gives_no_form() {
        let full = format!("https://apply.workable.com/acme/j/{JOB}/apply");
        assert_eq!(
            full_of(JOB, &format!("/acme/j/{JOB}/apply")),
            Some(full.clone())
        );
        assert_eq!(full_of(JOB, &full), Some(full));
        for location in [
            "/oops".to_string(),
            format!("/j/{JOB}"),
            "/acme/j/0000000000".to_string(),
            format!("https://evil.example/acme/j/{JOB}"),
            format!("//evil.example/acme/j/{JOB}"),
            format!("http://apply.workable.com/acme/j/{JOB}"),
        ] {
            assert_eq!(full_of(JOB, &location), None, "{location}");
        }
    }
}
