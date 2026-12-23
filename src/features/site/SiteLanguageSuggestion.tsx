import React from 'react';
import { X } from '@phosphor-icons/react';
import { splitSitePath, suggestedLanguage, switchTarget } from '../../../shared/siteLanguages';
import { useSiteLanguageList, useSitePath } from './siteLanguageContext';
import { useLanguageStyles } from './useLanguageStyles';
import { hasSiteLanguageChoice, rememberChosenLanguage } from './siteLanguageCookie';

export const SUGGESTION_DISMISSED_KEY = 'oq_language_suggestion_closed';

function dismissed(): boolean {
  try {
    return window.localStorage.getItem(SUGGESTION_DISMISSED_KEY) !== null;
  } catch {
    return true; // Закрыть навсегда было бы негде: лучше не предлагать.
  }
}

/**
 * B874: строка «есть версия на вашем языке». Только предлагает, не переносит, и
 * появляется после загрузки: в пререндере и у поискового робота текст не меняется.
 */
export function SiteLanguageSuggestion() {
  const path = useSitePath();
  const languages = useSiteLanguageList();
  const [code, setCode] = React.useState<string | null>(null);
  React.useEffect(() => {
    if (dismissed() || hasSiteLanguageChoice()) return;
    const found = suggestedLanguage(navigator.languages, splitSitePath(path).code, languages);
    setCode(found?.code ?? null);
  }, [path, languages]);
  const language = languages.find((item) => item.code === code);
  useLanguageStyles(Boolean(language?.suggestion));
  if (!language?.suggestion) return null;
  const close = () => {
    setCode(null);
    try {
      window.localStorage.setItem(SUGGESTION_DISMISSED_KEY, '1');
    } catch {
      // Хранилище закрыто: строка вернётся при следующем заходе.
    }
  };
  return (
    <aside className="ps-langhint" lang={language.htmlLang}>
      <div className="ps-wrap">
        <span>{language.suggestion.text}</span>
        <a
          href={switchTarget(path, language.code, languages)}
          onClick={() => rememberChosenLanguage(language.htmlLang)}
        >
          {language.suggestion.action}
        </a>
        <button type="button" aria-label={language.suggestion.dismiss} onClick={close}>
          <X size={18} aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
