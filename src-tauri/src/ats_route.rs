//! B1011: employer forms are opened through the server, not from the candidate's address.

use crate::tunnel_manager::{TunnelConfig, TunnelManager};
use base64::{engine::general_purpose::STANDARD as BASE64, Engine as _};
use serde::Deserialize;
use serde_json::json;
use std::{
    collections::BTreeMap,
    sync::{Arc, Mutex},
};
use tauri::{AppHandle, Manager, Url};
use tauri_plugin_shell::process::CommandEvent;
use tokio::sync::mpsc::Receiver;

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

/// The route of the open form and whether its tunnel is up: the app's own requests follow it.
static OPEN: Mutex<Option<(Bootstrap, bool)>> = Mutex::new(None);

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
    let host = host.trim_end_matches('.');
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

#[derive(Debug, PartialEq, Eq)]
pub enum Path {
    Direct,
    Tunnel,
    Refused,
}

/// Where one of the app's own requests goes.
pub fn path(host: &str, route: &Bootstrap, up: bool) -> Path {
    match decide(host, route, true) {
        Ok(false) => Path::Direct,
        Ok(true) if up => Path::Tunnel,
        _ => Path::Refused,
    }
}

fn allowed(c: &TunnelConfig) -> Vec<&String> {
    c.allow_domains.iter().chain(&c.allow_hosts).collect()
}

fn suffixes(c: &TunnelConfig) -> Vec<String> {
    c.allow_domains.iter().map(|d| format!(".{d}")).collect()
}

/// The name a form page asked for and did not get, as a journal code: no path, no address.
pub fn blocked_host(line: &str) -> Option<String> {
    let (destination, _) = line
        .split_once("open connection to ")?
        .1
        .split_once(" using outbound/block")?;
    let host = destination.rsplit_once(':')?.0.to_ascii_lowercase();
    Some(host.replace('.', "_").chars().take(60).collect())
}

pub fn watch_refusals(app: AppHandle, mut events: Receiver<CommandEvent>) {
    tauri::async_runtime::spawn(async move {
        while let Some(event) = events.recv().await {
            if let CommandEvent::Stderr(line) = event {
                if let Some(host) = blocked_host(&String::from_utf8_lossy(&line)) {
                    crate::ats_apply::note(&app, "forms-blocked", &host);
                }
            }
        }
    });
}

/// Everything the form window loads goes to the server; only the list is let through.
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
        {"type": "block", "tag": "block-out"},
        {"type": "ssh", "tag": "ssh-out", "server": c.remote_server, "server_port": c.remote_port, "user": c.ssh_user,
         "private_key": decoded(&c.ssh_private_key_base64)?, "host_key": [decoded(&c.ssh_host_key_base64)?],
         "host_key_algorithms": ["ssh-ed25519"]},
        {"type": "http", "tag": "forms-out", "server": "127.0.0.1", "server_port": REMOTE_PORT,
         "username": c.proxy_username, "password": c.proxy_password, "detour": "ssh-out"}
      ],
      "route": {
        "rules": [{"domain": allowed(c), "domain_suffix": suffixes(c), "outbound": "forms-out"}],
        "final": "block-out",
        "auto_detect_interface": true
      }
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

async fn raise(app: &AppHandle, config: &TunnelConfig) -> Result<(), ()> {
    let manager = app.try_state::<FormsTunnel>().ok_or(())?.0.clone();
    if manager.serves(config).await {
        return Ok(());
    }
    manager.start(app, config.clone()).await.map_err(|error| {
        // Only the code: the text after it may name addresses.
        let code = error.split(':').next().unwrap_or_default();
        crate::ats_apply::note(app, "forms-tunnel", code);
    })?;
    Ok(())
}

fn remember(open: Option<(Bootstrap, bool)>) {
    if let Ok(mut held) = OPEN.lock() {
        *held = open;
    }
}

/// Chooses the route of the form at `url` and says whether its window is tunnelled.
/// The tunnel is raised for any form while the route is on: an employer's page may
/// lead on to a platform. A tunnel that did not come up reads as a site that did
/// not open — the application waits — unless the form is the employer's own.
pub async fn prepare(app: &AppHandle, url: &str, route: &Bootstrap) -> Result<bool, String> {
    const NOT_OPENED: &str = "page_not_loaded";
    if !supported() {
        remember(None);
        return Ok(false);
    }
    let host = Url::parse(url)
        .ok()
        .and_then(|url| url.host_str().map(str::to_string))
        .unwrap_or_default();
    let needed = decide(&host, route, true);
    let up = match route {
        Bootstrap::On {
            config,
            domains,
            hosts,
        } => {
            let access = TunnelConfig {
                allow_domains: domains.clone(),
                allow_hosts: hosts.clone(),
                ..config.clone()
            };
            raise(app, &access).await.is_ok()
        }
        _ => false,
    };
    remember(Some((route.clone(), up)));
    match needed {
        Ok(true) if up => Ok(true),
        Ok(false) => Ok(false),
        _ => Err(NOT_OPENED.to_string()),
    }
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

/// The app's own requests about the form take the same route as its window.
/// `None`: this address must not be asked directly and the tunnel is not there.
pub fn through(builder: reqwest::ClientBuilder, url: &str) -> Option<reqwest::ClientBuilder> {
    let host = Url::parse(url).ok()?.host_str()?.to_string();
    let chosen = match OPEN.lock().ok()?.as_ref() {
        Some((route, up)) => path(&host, route, *up),
        None => Path::Direct,
    };
    match chosen {
        Path::Direct => Some(builder),
        Path::Tunnel => {
            let proxy = format!("http://127.0.0.1:{LOCAL_PORT}");
            Some(builder.proxy(reqwest::Proxy::all(proxy).ok()?))
        }
        Path::Refused => None,
    }
}

/// Stops the tunnel once the form window is gone for good.
pub async fn release(app: &AppHandle) {
    remember(None);
    if let Some(tunnel) = app.try_state::<FormsTunnel>() {
        let _ = tunnel.0.stop().await;
    }
}

#[cfg(test)]
#[path = "ats_route_tests.rs"]
mod tests;
