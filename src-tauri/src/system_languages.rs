//! B845: языки системы по порядку выбора человека. WebKit сообщает странице только первый
//! из них, а регистрация уходит мимо браузера и без `Accept-Language`: без этого списка
//! казахский первым и русский вторым дал бы английский кабинет.

#[cfg(target_os = "macos")]
fn preferred() -> Vec<String> {
    objc2_foundation::NSLocale::preferredLanguages()
        .iter()
        .map(|language| language.to_string())
        .collect()
}

/// Windows и Linux: полный список даёт сам WebView (`navigator.languages`).
#[cfg(not(target_os = "macos"))]
fn preferred() -> Vec<String> {
    Vec::new()
}

#[tauri::command]
pub fn system_languages() -> Vec<String> {
    preferred()
}

#[cfg(all(test, target_os = "macos"))]
mod tests {
    #[test]
    fn returns_language_tags() {
        let languages = super::preferred();
        assert!(!languages.is_empty());
        assert!(languages
            .iter()
            .all(|tag| tag.chars().all(|c| c.is_ascii_alphanumeric() || c == '-')));
    }
}
