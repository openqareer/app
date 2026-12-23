import React from 'react';
import { GLOBE_ICON_HREF, languageButtonCode } from '../../../shared/publicSiteChrome';
import {
  openSiteLanguages,
  splitSitePath,
  switchTarget,
  type SiteLanguage,
} from '../../../shared/siteLanguages';
import { SiteLanguageStaticContext, useSitePath, useSiteLanguageList } from './siteLanguageContext';
import { useLanguageStyles } from './useLanguageStyles';
import { rememberChosenLanguage } from './siteLanguageCookie';

/** Список ссылок: выбранный язык отмечен `aria-current` и знаком, не только цветом. */
function LanguageLinks({
  path,
  languages,
}: {
  readonly path: string;
  readonly languages: readonly SiteLanguage[];
}) {
  const current = splitSitePath(path).code;
  return (
    <>
      {openSiteLanguages(languages).map((language) => (
        <a
          key={language.code}
          href={switchTarget(path, language.code, languages)}
          lang={language.htmlLang}
          aria-current={language.code === current ? 'true' : undefined}
          onClick={() => rememberChosenLanguage(language.htmlLang)}
        >
          {language.name}
        </a>
      ))}
    </>
  );
}

/** Escape и щелчок мимо закрывают список; открытие — штатный `<details>`. */
function useCloseOutside(details: React.RefObject<HTMLDetailsElement | null>) {
  React.useEffect(() => {
    const close = () => details.current?.removeAttribute('open');
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !details.current?.open) return;
      close();
      details.current.querySelector('summary')?.focus();
    };
    const onClick = (event: MouseEvent) => {
      if (!details.current?.contains(event.target as Node)) close();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
    };
  }, [details]);
}

/**
 * B874: кнопка языка в шапке на любой ширине: с названием языка, на телефоне — с кодом. Ссылки
 * рисуются при раскрытии: у страниц-инструментов бюджет на размер документа, а поисковику пары
 * языков называет `hreflang`. На странице без приложения ссылки стоят в документе сразу, а выбор и
 * Escape берёт на себя `oq-lang-3.js`.
 */
export function SiteLanguageSwitcher() {
  const path = useSitePath();
  const languages = useSiteLanguageList();
  const details = React.useRef<HTMLDetailsElement>(null);
  const isStatic = React.useContext(SiteLanguageStaticContext);
  useCloseOutside(details);
  const [expanded, setExpanded] = React.useState(false);
  useLanguageStyles(openSiteLanguages(languages).length > 1);
  if (openSiteLanguages(languages).length < 2) return null;
  const current = languages.find((language) => language.code === splitSitePath(path).code)!;
  return (
    <details
      className="ps-lang is-bar"
      ref={details}
      onToggle={(event) => setExpanded(event.currentTarget.open)}
    >
      <summary aria-label={`${current.switcherLabel}: ${current.name}`}>
        <svg width="18" height="18" aria-hidden="true">
          <use href={GLOBE_ICON_HREF} />
        </svg>
        <span className="ps-lang-name">{current.name}</span>
        <span className="ps-lang-code" hidden>
          {languageButtonCode(current)}
        </span>
      </summary>
      {expanded || isStatic ? (
        <div className="ps-lang-list">
          <LanguageLinks path={path} languages={languages} />
        </div>
      ) : null}
    </details>
  );
}
