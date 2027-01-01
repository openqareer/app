//! B1013: the password of a site account, shown in a sheet of the app itself
//! after Touch ID or the password of the Mac. The cabinet page never gets it.

use crate::shell_language::pick;
use crate::site_vault::Pass;
use block2::RcBlock;
use objc2::rc::Retained;
use objc2::runtime::Bool;
use objc2::MainThreadMarker;
use objc2_app_kit::{
    NSAlert, NSAlertFirstButtonReturn, NSModalResponse, NSPasteboard, NSPasteboardContentsOptions,
    NSPasteboardTypeString, NSWindow, NSWindowSharingType,
};
use objc2_foundation::{NSError, NSString};
use objc2_local_authentication::{LAContext, LAPolicy};
use std::cell::RefCell;
use std::time::Duration;
use tauri::{AppHandle, Manager};

const SHOWN_FOR: Duration = Duration::from_secs(30);
const COPIED_FOR: Duration = Duration::from_secs(60);
const ANSWER_LIMIT: Duration = Duration::from_secs(120);
/// Clipboard managers leave entries of this type out of their history.
const CONCEALED: &str = "org.nspasteboard.ConcealedType";

thread_local! {
    /// The open sheet; lives on the main thread only.
    static OPEN: RefCell<Option<Retained<NSAlert>>> = const { RefCell::new(None) };
}

/// Waits for the owner of the Mac on a thread of its own: the answer comes to a
/// block on another one, and the context has to live until then.
fn owner_is_here() -> Result<(), String> {
    let (sender, receiver) = std::sync::mpsc::channel::<bool>();
    let reply = RcBlock::new(move |passed: Bool, _error: *mut NSError| {
        let _ = sender.send(passed.as_bool());
    });
    let reason = NSString::from_str(pick("показать пароль от сайта", "show the site password"));
    // SAFETY: a plain context, a valid string and a block that owns what it uses.
    let context = unsafe { LAContext::new() };
    unsafe {
        context.evaluatePolicy_localizedReason_reply(
            LAPolicy::DeviceOwnerAuthentication,
            &reason,
            &reply,
        );
    }
    let passed = receiver.recv_timeout(ANSWER_LIMIT);
    // Takes the system question away when nobody answered it.
    unsafe { context.invalidate() };
    match passed {
        Ok(true) => Ok(()),
        _ => Err("account_owner_not_confirmed".to_string()),
    }
}

/// On this Mac only (no shared clipboard), marked as a secret, gone in a minute
/// unless something else was copied since.
fn copy(app: &AppHandle, password: &str) {
    let board = NSPasteboard::generalPasteboard();
    board.prepareForNewContentsWithOptions(NSPasteboardContentsOptions::CurrentHostOnly);
    // SAFETY: a constant of AppKit.
    board.setString_forType(&NSString::from_str(password), unsafe {
        NSPasteboardTypeString
    });
    board.setString_forType(&NSString::from_str(""), &NSString::from_str(CONCEALED));
    let copied = board.changeCount();
    later(app, COPIED_FOR, move || {
        let board = NSPasteboard::generalPasteboard();
        if board.changeCount() == copied {
            board.clearContents();
        }
    });
}

fn later(app: &AppHandle, wait: Duration, act: impl FnOnce() + Send + 'static) {
    let app = app.clone();
    tauri::async_runtime::spawn(async move {
        tokio::time::sleep(wait).await;
        // The app is closing: its sheet closes with it.
        let _ = app.run_on_main_thread(act);
    });
}

/// The cabinet of another candidate must not stand behind this one's password.
pub fn close_open(app: &AppHandle) {
    // The app is closing: its sheet closes with it.
    let _ = app.run_on_main_thread(|| {
        if let Some(alert) = OPEN.with_borrow(Clone::clone) {
            close(&alert);
        }
    });
}

fn close(alert: &NSAlert) {
    let sheet = alert.window();
    if let Some(parent) = sheet.sheetParent() {
        parent.endSheet(&sheet);
    }
}

fn open_sheet(app: &AppHandle, site: &str, email: &str, password: String) -> Result<(), String> {
    let thread = MainThreadMarker::new().ok_or("account_window_unavailable")?;
    let raw = app
        .get_window("main")
        .and_then(|window| window.ns_window().ok())
        .ok_or("account_window_unavailable")?;
    // SAFETY: Tauri returns its live NSWindow, and this is the main thread.
    let parent =
        unsafe { Retained::retain(raw.cast::<NSWindow>()) }.ok_or("account_window_unavailable")?;
    if OPEN.with_borrow(Option::is_some) {
        return Err("account_busy".to_string());
    }
    let alert = NSAlert::new(thread);
    alert.setMessageText(&NSString::from_str(site));
    alert.setInformativeText(&NSString::from_str(&format!("{email}\n{password}")));
    alert.addButtonWithTitle(&NSString::from_str(pick(
        "Скопировать пароль",
        "Copy password",
    )));
    alert.addButtonWithTitle(&NSString::from_str(pick("Закрыть", "Close")));
    // Neither a screenshot nor a call recording gets the password.
    alert.window().setSharingType(NSWindowSharingType::None);

    let owner = app.clone();
    let done = RcBlock::new(move |pressed: NSModalResponse| {
        OPEN.take();
        if pressed == NSAlertFirstButtonReturn {
            copy(&owner, &password);
        }
    });
    alert.beginSheetModalForWindow_completionHandler(&parent, Some(&done));
    // The number of the sheet tells it from one opened later.
    let number = alert.window().windowNumber();
    OPEN.set(Some(alert));
    later(app, SHOWN_FOR, move || {
        let open = OPEN.with_borrow(Clone::clone);
        if let Some(alert) = open.filter(|alert| alert.window().windowNumber() == number) {
            close(&alert);
        }
    });
    Ok(())
}

/// `read` takes the password only after the owner of the Mac was confirmed.
pub async fn show(
    app: &AppHandle,
    site: String,
    pass: Pass,
    read: impl AsyncFnOnce() -> Result<(String, String), String>,
) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(owner_is_here)
        .await
        .map_err(|_| "account_owner_not_confirmed")??;
    let (email, password) = read().await?;
    let (sender, receiver) = tokio::sync::oneshot::channel();
    let inner = app.clone();
    app.run_on_main_thread(move || {
        // A sign-out either comes first and there is no sheet, or it closes the sheet.
        let _ = sender.send(pass.during(|| open_sheet(&inner, &site, &email, password)));
    })
    .map_err(|_| "account_window_unavailable")?;
    receiver.await.map_err(|_| "account_window_unavailable")?
}
