//! B874: язык меню в трее и индикатора записи. До окна это язык системы, дальше тот же,
//! что у окна (команда `set_shell_language`). Языки — те же, что у кабинета (B845).

use std::sync::atomic::{AtomicU8, Ordering};

#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Language {
    Russian,
    English,
    German,
    Spanish,
    French,
    Portuguese,
}

impl Language {
    pub(crate) const ALL: [Self; 6] = [
        Self::Russian,
        Self::English,
        Self::German,
        Self::Spanish,
        Self::French,
        Self::Portuguese,
    ];

    /// `de-AT` — немецкий, `pt` и `pt-PT` — бразильский португальский, как в кабинете.
    fn from_tag(tag: &str) -> Option<Self> {
        let base = tag.split(['-', '_']).next().unwrap_or_default();
        match base.to_ascii_lowercase().as_str() {
            "ru" => Some(Self::Russian),
            "en" => Some(Self::English),
            "de" => Some(Self::German),
            "es" => Some(Self::Spanish),
            "fr" => Some(Self::French),
            "pt" => Some(Self::Portuguese),
            _ => None,
        }
    }
}

static CURRENT: AtomicU8 = AtomicU8::new(Language::Russian as u8);

/// Русский, если он есть в языках системы где угодно (правило окна и сайта), иначе первый из
/// наших, затем английский. Пустой список (Windows и Linux) оставляет русский, пока окно не
/// назовёт свой язык.
fn system_choice(tags: &[String]) -> Language {
    let ours = || tags.iter().filter_map(|tag| Language::from_tag(tag));
    if tags.is_empty() || ours().any(|language| language == Language::Russian) {
        return Language::Russian;
    }
    ours().next().unwrap_or(Language::English)
}

pub(crate) fn current() -> Language {
    let index = usize::from(CURRENT.load(Ordering::Relaxed));
    Language::ALL
        .get(index)
        .copied()
        .unwrap_or(Language::English)
}

fn store(language: Language) {
    CURRENT.store(language as u8, Ordering::Relaxed);
}

pub fn init() {
    store(system_choice(&crate::system_languages::system_languages()));
}

/// Язык окна; незнакомый — английский.
pub fn set(tag: &str) {
    store(Language::from_tag(tag).unwrap_or(Language::English));
}

pub fn is_russian() -> bool {
    current() == Language::Russian
}

pub fn pick(russian: &'static str, english: &'static str) -> &'static str {
    if is_russian() {
        russian
    } else {
        translated(english)
    }
}

/// Перевод строки меню по её английскому тексту на язык окна.
pub fn translated(english: &'static str) -> &'static str {
    translation(current(), english)
}

/// Строки по порядку: немецкий, испанский, французский, португальский.
const TRANSLATIONS: [(&str, [&str; 4]); 13] = [
    (
        "show the site password",
        [
            "das Passwort der Website anzeigen",
            "mostrar la contraseña del sitio",
            "afficher le mot de passe du site",
            "mostrar a senha do site",
        ],
    ),
    (
        "Copy password",
        [
            "Passwort kopieren",
            "Copiar contraseña",
            "Copier le mot de passe",
            "Copiar senha",
        ],
    ),
    ("Close", ["Schließen", "Cerrar", "Fermer", "Fechar"]),
    (
        "Open OpenQareer",
        [
            "OpenQareer öffnen",
            "Abrir OpenQareer",
            "Ouvrir OpenQareer",
            "Abrir OpenQareer",
        ],
    ),
    ("Quit", ["Beenden", "Salir", "Quitter", "Sair"]),
    ("Help", ["Hilfe", "Ayuda", "Aide", "Ajuda"]),
    (
        "● Recording",
        ["● Aufnahme", "● Grabando", "● Enregistrement", "● Gravando"],
    ),
    (
        "Recording in progress",
        [
            "Aufnahme läuft",
            "Grabación en curso",
            "Enregistrement en cours",
            "Gravação em andamento",
        ],
    ),
    (
        "Notifications blocked in macOS settings",
        [
            "Mitteilungen in den macOS-Einstellungen blockiert",
            "Notificaciones bloqueadas en los ajustes de macOS",
            "Notifications bloquées dans les réglages macOS",
            "Notificações bloqueadas nos ajustes do macOS",
        ],
    ),
    (
        "Notifications unavailable:",
        [
            "Mitteilungen nicht verfügbar:",
            "Notificaciones no disponibles:",
            "Notifications indisponibles :",
            "Notificações indisponíveis:",
        ],
    ),
    (
        "notification service error",
        [
            "Fehler des Mitteilungsdienstes",
            "error del servicio de notificaciones",
            "erreur du service de notifications",
            "erro no serviço de notificações",
        ],
    ),
    (
        "Turn off notifications",
        [
            "Mitteilungen ausschalten",
            "Desactivar notificaciones",
            "Désactiver les notifications",
            "Desativar notificações",
        ],
    ),
    (
        "Turn on notifications",
        [
            "Mitteilungen einschalten",
            "Activar notificaciones",
            "Activer les notifications",
            "Ativar notificações",
        ],
    ),
];

fn translation(language: Language, english: &'static str) -> &'static str {
    let column = match language {
        Language::German => 0,
        Language::Spanish => 1,
        Language::French => 2,
        Language::Portuguese => 3,
        Language::Russian | Language::English => return english,
    };
    TRANSLATIONS
        .iter()
        .find(|(key, _)| *key == english)
        .map_or(english, |(_, texts)| texts[column])
}

#[cfg(test)]
mod tests {
    use super::{system_choice, translation, Language};

    fn choice(list: &[&str]) -> Language {
        let tags: Vec<String> = list.iter().map(|tag| (*tag).to_string()).collect();
        system_choice(&tags)
    }

    #[test]
    fn russian_anywhere_in_the_list_wins() {
        assert_eq!(choice(&["kk-KZ", "ru-RU", "en-US"]), Language::Russian);
        assert_eq!(choice(&["en-US", "ru-RU"]), Language::Russian);
        assert_eq!(choice(&[]), Language::Russian);
    }

    #[test]
    fn the_first_cabinet_language_wins_then_english() {
        assert_eq!(choice(&["de-DE", "en-US"]), Language::German);
        assert_eq!(choice(&["pt-PT"]), Language::Portuguese);
        assert_eq!(choice(&["ja-JP", "fr-CA"]), Language::French);
        assert_eq!(choice(&["ja-JP"]), Language::English);
    }

    #[test]
    fn menu_strings_follow_the_language() {
        assert_eq!(translation(Language::German, "Quit"), "Beenden");
        assert_eq!(translation(Language::English, "Quit"), "Quit");
        assert_eq!(translation(Language::Spanish, "unknown"), "unknown");
    }
}
