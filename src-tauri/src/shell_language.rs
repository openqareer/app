//! B874: язык меню в трее и индикатора записи. До окна это язык системы, дальше тот же,
//! что у окна (команда `set_shell_language`). Языков два: русский и английский.

use std::sync::atomic::{AtomicBool, Ordering};

static RUSSIAN: AtomicBool = AtomicBool::new(true);

/// Русский, если он есть в языках системы где угодно (правило окна и сайта), иначе английский.
/// Пустой список (Windows и Linux) оставляет русский, пока окно не назовёт свой язык.
fn lists_russian(tags: &[String]) -> bool {
    tags.is_empty()
        || tags
            .iter()
            .filter_map(|tag| tag.split('-').next())
            .any(|base| base.eq_ignore_ascii_case("ru"))
}

pub fn init() {
    set(lists_russian(&crate::system_languages::system_languages()));
}

pub fn set(russian: bool) {
    RUSSIAN.store(russian, Ordering::Relaxed);
}

pub fn is_russian() -> bool {
    RUSSIAN.load(Ordering::Relaxed)
}

pub fn pick(russian: &'static str, english: &'static str) -> &'static str {
    if is_russian() {
        russian
    } else {
        english
    }
}

#[cfg(test)]
mod tests {
    use super::lists_russian;

    fn tags(list: &[&str]) -> Vec<String> {
        list.iter().map(|tag| (*tag).to_string()).collect()
    }

    #[test]
    fn russian_anywhere_in_the_list_wins() {
        assert!(lists_russian(&tags(&["kk-KZ", "ru-RU", "en-US"])));
        assert!(lists_russian(&tags(&["en-US", "ru-RU"])));
        assert!(!lists_russian(&tags(&["de-DE", "en-US"])));
        assert!(lists_russian(&[]));
    }
}
