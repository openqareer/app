//! B979: a board that did not open for this visitor: no answer at all, or a
//! refusal. Neither says anything of the vacancy.

use std::time::Duration;

pub(crate) const NOT_OPENED: &str = "page_not_loaded";

/// The same codes the form page reads as a refusal (`refused` in `ats_form.js`).
fn is_refusal(status: u16) -> bool {
    matches!(status, 403 | 429 | 451) || status >= 500
}

/// One request without redirects. An answer about the address itself, 404 among
/// them, comes back; a refusal and a lost connection are `NOT_OPENED`.
pub(crate) async fn ask(url: &str, wait: Duration) -> Result<reqwest::Response, String> {
    let client = crate::ats_route::through(reqwest::Client::builder(), url)
        .ok_or(NOT_OPENED)?
        .timeout(wait)
        .redirect(reqwest::redirect::Policy::none())
        .build()
        .map_err(|_| "ats_posting_unavailable")?;
    let answer = client.get(url).send().await.map_err(|_| NOT_OPENED)?;
    if is_refusal(answer.status().as_u16()) {
        return Err(NOT_OPENED.to_string());
    }
    Ok(answer)
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::{Read, Write};
    use std::net::TcpListener;

    /// Answers one request with `head`; an empty one drops the connection.
    fn site(head: &'static str) -> String {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let address = listener.local_addr().unwrap();
        std::thread::spawn(move || {
            let (mut stream, _) = listener.accept().unwrap();
            let _ = stream.read(&mut [0; 1024]);
            let _ = stream.write_all(head.as_bytes());
        });
        format!("http://{address}/")
    }

    fn asked(head: &'static str) -> Result<u16, String> {
        let url = site(head);
        tauri::async_runtime::block_on(ask(&url, Duration::from_secs(5)))
            .map(|answer| answer.status().as_u16())
    }

    #[test]
    fn a_refusal_and_a_dropped_connection_are_a_site_that_did_not_open() {
        for head in [
            "HTTP/1.1 403 Forbidden\r\ncontent-length: 0\r\n\r\n",
            "HTTP/1.1 429 Too Many Requests\r\ncontent-length: 0\r\n\r\n",
            "HTTP/1.1 503 Service Unavailable\r\ncontent-length: 0\r\n\r\n",
            "",
        ] {
            assert_eq!(asked(head), Err(NOT_OPENED.to_string()), "{head}");
        }
    }

    #[test]
    fn an_answer_about_the_address_is_not_a_refusal() {
        for (head, status) in [
            ("HTTP/1.1 200 OK\r\ncontent-length: 0\r\n\r\n", 200),
            (
                "HTTP/1.1 302 Found\r\nlocation: /a\r\ncontent-length: 0\r\n\r\n",
                302,
            ),
            ("HTTP/1.1 404 Not Found\r\ncontent-length: 0\r\n\r\n", 404),
        ] {
            assert_eq!(asked(head), Ok(status), "{head}");
        }
    }

    #[test]
    fn a_site_that_never_answers_is_not_waited_for_longer_than_told() {
        let listener = TcpListener::bind("127.0.0.1:0").unwrap();
        let url = format!("http://{}/", listener.local_addr().unwrap());
        let answer = tauri::async_runtime::block_on(ask(&url, Duration::from_millis(200)));
        assert_eq!(answer.err().as_deref(), Some(NOT_OPENED));
    }
}
