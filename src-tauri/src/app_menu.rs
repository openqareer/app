//! B948: строка меню macOS на языке кабинета. Без своего меню Tauri ставит английское.
//! Пункты те же, что у него; системные добавки (диктовка, эмодзи) переводит сама macOS.

#![cfg_attr(not(target_os = "macos"), allow(dead_code))]

use crate::shell_language::Language;

pub struct MenuLabels {
    pub about: &'static str,
    pub services: &'static str,
    pub hide: &'static str,
    pub hide_others: &'static str,
    pub show_all: &'static str,
    pub quit: &'static str,
    pub file: &'static str,
    pub close_window: &'static str,
    pub edit: &'static str,
    pub undo: &'static str,
    pub redo: &'static str,
    pub cut: &'static str,
    pub copy: &'static str,
    pub paste: &'static str,
    pub select_all: &'static str,
    pub view: &'static str,
    pub full_screen: &'static str,
    pub window: &'static str,
    pub minimize: &'static str,
    pub zoom: &'static str,
}

const fn from_list(t: [&'static str; 20]) -> MenuLabels {
    MenuLabels {
        about: t[0],
        services: t[1],
        hide: t[2],
        hide_others: t[3],
        show_all: t[4],
        quit: t[5],
        file: t[6],
        close_window: t[7],
        edit: t[8],
        undo: t[9],
        redo: t[10],
        cut: t[11],
        copy: t[12],
        paste: t[13],
        select_all: t[14],
        view: t[15],
        full_screen: t[16],
        window: t[17],
        minimize: t[18],
        zoom: t[19],
    }
}

#[rustfmt::skip]
pub fn labels(language: Language) -> MenuLabels {
    from_list(match language {
        Language::Russian => [
            "О программе OpenQareer", "Службы", "Скрыть OpenQareer", "Скрыть остальные",
            "Показать все", "Завершить OpenQareer", "Файл", "Закрыть окно", "Правка", "Отменить",
            "Повторить", "Вырезать", "Скопировать", "Вставить", "Выбрать все", "Вид",
            "Во весь экран", "Окно", "Свернуть", "Изменить масштаб",
        ],
        Language::English => [
            "About OpenQareer", "Services", "Hide OpenQareer", "Hide Others", "Show All",
            "Quit OpenQareer", "File", "Close Window", "Edit", "Undo", "Redo", "Cut", "Copy",
            "Paste", "Select All", "View", "Enter Full Screen", "Window", "Minimize", "Zoom",
        ],
        Language::German => [
            "Über OpenQareer", "Dienste", "OpenQareer ausblenden", "Andere ausblenden",
            "Alle einblenden", "OpenQareer beenden", "Ablage", "Fenster schließen", "Bearbeiten",
            "Widerrufen", "Wiederholen", "Ausschneiden", "Kopieren", "Einsetzen",
            "Alles auswählen", "Darstellung", "Vollbild ein", "Fenster", "Im Dock ablegen",
            "Zoomen",
        ],
        Language::Spanish => [
            "Acerca de OpenQareer", "Servicios", "Ocultar OpenQareer", "Ocultar otros",
            "Mostrar todo", "Salir de OpenQareer", "Archivo", "Cerrar ventana", "Edición",
            "Deshacer", "Rehacer", "Cortar", "Copiar", "Pegar", "Seleccionar todo",
            "Visualización", "Pantalla completa", "Ventana", "Minimizar", "Zoom",
        ],
        Language::French => [
            "À propos d’OpenQareer", "Services", "Masquer OpenQareer", "Masquer les autres",
            "Tout afficher", "Quitter OpenQareer", "Fichier", "Fermer la fenêtre", "Édition",
            "Annuler", "Rétablir", "Couper", "Copier", "Coller", "Tout sélectionner",
            "Présentation", "Plein écran", "Fenêtre", "Réduire", "Agrandir",
        ],
        Language::Portuguese => [
            "Sobre o OpenQareer", "Serviços", "Ocultar OpenQareer", "Ocultar Outros",
            "Mostrar Tudo", "Encerrar OpenQareer", "Arquivo", "Fechar Janela", "Editar",
            "Desfazer", "Refazer", "Recortar", "Copiar", "Colar", "Selecionar Tudo",
            "Visualizar", "Tela Cheia", "Janela", "Minimizar", "Zoom",
        ],
    })
}

/// Ставит меню на языке оболочки; при смене языка зовётся снова.
#[cfg(target_os = "macos")]
pub fn apply(app: &tauri::AppHandle) -> tauri::Result<()> {
    use tauri::menu::{
        AboutMetadata, Menu, PredefinedMenuItem as Item, Submenu, HELP_SUBMENU_ID,
        WINDOW_SUBMENU_ID,
    };

    let text = labels(crate::shell_language::current());
    let about = AboutMetadata {
        name: Some("OpenQareer".into()),
        version: Some(app.package_info().version.to_string()),
        ..AboutMetadata::default()
    };
    let application = Submenu::with_items(
        app,
        "OpenQareer",
        true,
        &[
            &Item::about(app, Some(text.about), Some(about))?,
            &Item::separator(app)?,
            &Item::services(app, Some(text.services))?,
            &Item::separator(app)?,
            &Item::hide(app, Some(text.hide))?,
            &Item::hide_others(app, Some(text.hide_others))?,
            &Item::show_all(app, Some(text.show_all))?,
            &Item::separator(app)?,
            &Item::quit(app, Some(text.quit))?,
        ],
    )?;
    let file = Submenu::with_items(
        app,
        text.file,
        true,
        &[&Item::close_window(app, Some(text.close_window))?],
    )?;
    let edit = Submenu::with_items(
        app,
        text.edit,
        true,
        &[
            &Item::undo(app, Some(text.undo))?,
            &Item::redo(app, Some(text.redo))?,
            &Item::separator(app)?,
            &Item::cut(app, Some(text.cut))?,
            &Item::copy(app, Some(text.copy))?,
            &Item::paste(app, Some(text.paste))?,
            &Item::select_all(app, Some(text.select_all))?,
        ],
    )?;
    let view = Submenu::with_items(
        app,
        text.view,
        true,
        &[&Item::fullscreen(app, Some(text.full_screen))?],
    )?;
    let window = Submenu::with_id_and_items(
        app,
        WINDOW_SUBMENU_ID,
        text.window,
        true,
        &[
            &Item::minimize(app, Some(text.minimize))?,
            &Item::maximize(app, Some(text.zoom))?,
            &Item::separator(app)?,
            &Item::close_window(app, Some(text.close_window))?,
        ],
    )?;
    // macOS сама подписывает «Справку» и держит в ней поиск по меню.
    let help = Submenu::with_id(app, HELP_SUBMENU_ID, help_title(), true)?;
    app.set_menu(Menu::with_items(
        app,
        &[&application, &file, &edit, &view, &window, &help],
    )?)?;
    Ok(())
}

#[cfg(target_os = "macos")]
fn help_title() -> &'static str {
    crate::shell_language::pick("Справка", "Help")
}

#[cfg(test)]
mod tests {
    use super::{labels, MenuLabels};
    use crate::shell_language::Language;

    fn all(menu: &MenuLabels) -> [&'static str; 20] {
        [
            menu.about,
            menu.services,
            menu.hide,
            menu.hide_others,
            menu.show_all,
            menu.quit,
            menu.file,
            menu.close_window,
            menu.edit,
            menu.undo,
            menu.redo,
            menu.cut,
            menu.copy,
            menu.paste,
            menu.select_all,
            menu.view,
            menu.full_screen,
            menu.window,
            menu.minimize,
            menu.zoom,
        ]
    }

    #[test]
    fn the_menu_is_written_in_the_cabinet_language() {
        let russian = labels(Language::Russian);
        assert_eq!(russian.edit, "Правка");
        assert_eq!(russian.paste, "Вставить");
        assert_eq!(russian.quit, "Завершить OpenQareer");
        assert_eq!(labels(Language::English).edit, "Edit");
        assert_eq!(labels(Language::German).edit, "Bearbeiten");
    }

    #[test]
    fn every_language_names_every_item_and_the_product_as_it_is_written() {
        let english = all(&labels(Language::English));
        for language in Language::ALL {
            let menu = labels(language);
            assert!(all(&menu).iter().all(|text| !text.is_empty()));
            for text in [menu.about, menu.hide, menu.quit] {
                assert!(text.contains("OpenQareer"), "{text}");
            }
            if language != Language::English {
                assert_ne!(all(&menu), english, "{language:?}");
            }
        }
    }
}
