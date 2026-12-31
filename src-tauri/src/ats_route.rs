//! B1011: employer forms are opened through the server, not from the candidate's address.

use crate::tunnel_manager::{TunnelConfig, TunnelManager};
use base64::{engine::general_purpose::STANDARD as BASE64, Engine as _};
use serde::Deserialize;
use serde_json::json;
use std::{
    collections::BTreeMap,
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc,
    },
};
use tauri::{AppHandle, Manager, Url};

/// The restricted forms proxy on the server: deploy/bootstrap-forms-tunnel.sh.
pub const REMOTE_PORT: u16 = 18_082;

#[derive(Debug, Clone, Default, Deserialize)]
#[serde(tag = "state", rename_all = "snake_case")]
pub enum Bootstrap {
    #[default]
    Off,
    Unavailable,
    On {
        config: TunnelConfig,
        domains: Vec<String>,
        hosts: Vec<String>,
    },
}

/// One list for the app, the server and the server's proxy rules.
const LIST: &str = include_str!("../../shared/formTunnelHosts.json");
const LOCAL_PORT: u16 = 10_887;
/// The engine's own store of a tunnelled window: a proxy set on a store stays on it.
const STORE_MASK: u8 = 0xa5;

/// The form on screen is served by the tunnel: its own requests go there too.
static ACTIVE: AtomicBool = AtomicBool::new(false);

pub struct FormsTunnel(pub Arc<TunnelManager>);

#[derive(Deserialize)]
struct Group {
    #[serde(default)]
    domains: Vec<String>,
    #[serde(default)]
    hosts: Vec<String>,
}

#[derive(Deserialize)]
struct List {
    platforms: BTreeMap<String, Group>,
}

fn covers(domains: &[String], hosts: &[String], host: &str) -> bool {
    hosts.iter().any(|known| known == host)
        || domains.iter().any(|domain| {
            host.strip_suffix(domain.as_str())
                .is_some_and(|rest| rest.is_empty() || rest.ends_with('.'))
        })
}

/// A platform of the shared list, switched on or not.
pub fn listed(host: &str) -> bool {
    serde_json::from_str::<List>(LIST).is_ok_and(|list| {
        list.platforms
            .values()
            .any(|group| covers(&group.domains, &group.hosts, host))
    })
}

/// `Err`: a platform whose form must not be opened directly, and no way to know the route.
pub fn decide(host: &str, route: &Bootstrap, supported: bool) -> Result<bool, ()> {
    if !supported || !listed(host) {
        return Ok(false);
    }
    match route {
        Bootstrap::Off => Ok(false),
        Bootstrap::Unavailable => Err(()),
        Bootstrap::On { domains, hosts, .. } => Ok(covers(domains, hosts, host)),
    }
}

/// Everything the form window loads goes to the server, which lets through only the list.
pub fn client_config(c: &TunnelConfig) -> Result<serde_json::Value, String> {
    let decoded = |value: &str| {
        BASE64
            .decode(value)
            .ok()
            .and_then(|bytes| String::from_utf8(bytes).ok())
            .ok_or("tunnel_ssh_key_invalid".to_string())
    };
    Ok(json!({
      "log": {"level": "warn", "timestamp": true},
      "inbounds": [{"type": "http", "tag": "forms-in", "listen": "127.0.0.1", "listen_port": c.local_http_port}],
      "outbounds": [
        {"type": "ssh", "tag": "ssh-out", "server": c.remote_server, "server_port": c.remote_port, "user": c.ssh_user,
         "private_key": decoded(&c.ssh_private_key_base64)?, "host_key": [decoded(&c.ssh_host_key_base64)?],
         "host_key_algorithms": ["ssh-ed25519"]},
        {"type": "http", "tag": "forms-out", "server": "127.0.0.1", "server_port": REMOTE_PORT,
         "username": c.proxy_username, "password": c.proxy_password, "detour": "ssh-out"}
      ],
      "route": {"final": "forms-out", "auto_detect_interface": true}
    }))
}

/// macOS gives a window its own proxy from version 14; older Macs open forms as before.
#[cfg(target_os = "macos")]
fn supported() -> bool {
    objc2_foundation::NSProcessInfo::processInfo()
        .operatingSystemVersion()
        .majorVersion
        >= 14
}

#[cfg(not(target_os = "macos"))]
fn supported() -> bool {
    true
}

/// Chooses the route of the form at `url` and raises the tunnel when it needs one.
/// A tunnel that did not come up reads as a site that did not open: the application waits.
pub async fn prepare(app: &AppHandle, url: &str, route: &Bootstrap) -> Result<bool, String> {
    const NOT_OPENED: &str = "page_not_loaded";
    let host = Url::parse(url)
        .ok()
        .and_then(|url| url.host_str().map(str::to_string))
        .unwrap_or_default();
    let tunnelled = decide(&host, route, supported()).map_err(|()| NOT_OPENED)?;
    if let (true, Bootstrap::On { config, .. }) = (tunnelled, route) {
        let manager = app.try_state::<FormsTunnel>().ok_or(NOT_OPENED)?.0.clone();
        if !manager.serves(config).await {
            manager.start(app, config.clone()).await.map_err(|error| {
                // Only the code: the text after it may name addresses.
                let code = error.split(':').next().unwrap_or_default();
                crate::ats_apply::note(app, "forms-tunnel", code);
                NOT_OPENED.to_string()
            })?;
        }
    }
    ACTIVE.store(tunnelled, Ordering::SeqCst);
    Ok(tunnelled)
}

pub fn window_proxy() -> Option<Url> {
    Url::parse(&format!("http://127.0.0.1:{LOCAL_PORT}")).ok()
}

pub fn window_store(mut identifier: [u8; 16], tunnelled: bool) -> [u8; 16] {
    if tunnelled {
        identifier[0] ^= STORE_MASK;
    }
    identifier
}

/// The app's own requests about the form on screen take the same route as its window.
pub fn through(builder: reqwest::ClientBuilder, url: &str) -> reqwest::ClientBuilder {
    let on_the_list = Url::parse(url)
        .ok()
        .is_some_and(|url| url.host_str().is_some_and(listed));
    let proxy = format!("http://127.0.0.1:{LOCAL_PORT}");
    match reqwest::Proxy::all(proxy) {
        Ok(proxy) if on_the_list && ACTIVE.load(Ordering::SeqCst) => builder.proxy(proxy),
        _ => builder,
    }
}

/// Stops the tunnel once the form window is gone for good.
pub async fn release(app: &AppHandle) {
    ACTIVE.store(false, Ordering::SeqCst);
    if let Some(tunnel) = app.try_state::<FormsTunnel>() {
        let _ = tunnel.0.stop().await;
    }
}

#[cfg(test)]
#[path = "ats_route_tests.rs"]
mod tests;
