//! B874: язык меню в трее и индикатора записи. До окна это язык системы, дальше тот же,
//! что у окна (команда `set_shell_language`). Языков два: русский и английский.

use std::sync::atomic::{AtomicBool, Ordering};

static RUSSIAN: AtomicBool = AtomicBool::new(true);

/// Русский для русской системы, иначе английский. Пустой список (Windows и Linux) оставляет
/// русский, пока окно не назовёт свой язык.
fn russian_first(tags: &[String]) -> bool {
    tags.iter()
        .find_map(|tag| match tag.split('-').next() {
            Some(base) if base.eq_ignore_ascii_case("ru") => Some(true),
            Some(base) if base.eq_ignore_ascii_case("en") => Some(false),
            _ => None,
        })
        .unwrap_or(tags.is_empty())
}

pub fn init() {
    set(russian_first(&crate::system_languages::system_languages()));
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
    use super::russian_first;

    fn tags(list: &[&str]) -> Vec<String> {
        list.iter().map(|tag| (*tag).to_string()).collect()
    }

    #[test]
    fn takes_the_first_of_russian_and_english() {
        assert!(russian_first(&tags(&["kk-KZ", "ru-RU", "en-US"])));
        assert!(!russian_first(&tags(&["en-US", "ru-RU"])));
        assert!(!russian_first(&tags(&["de-DE"])));
        assert!(russian_first(&[]));
    }
}
