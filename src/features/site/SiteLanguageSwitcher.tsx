import React from 'react';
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
 * B874: выпадающий список в шапке и тот же список внутри меню телефона. Ссылки
 * рисуются при раскрытии: у страниц-инструментов бюджет на размер документа, а
 * поисковику пары языков называет `hreflang`. На странице без приложения ссылки
 * стоят в документе сразу, а выбор и Escape берёт на себя `oq-lang-2.js`.
 */
export function SiteLanguageSwitcher({ where }: { readonly where: 'bar' | 'menu' }) {
  const path = useSitePath();
  const languages = useSiteLanguageList();
  const details = React.useRef<HTMLDetailsElement>(null);
  const isStatic = React.useContext(SiteLanguageStaticContext);
  useCloseOutside(details);
  const [expanded, setExpanded] = React.useState(false);
  useLanguageStyles(openSiteLanguages(languages).length > 1);
  if (openSiteLanguages(languages).length < 2) return null;
  const current = languages.find((language) => language.code === splitSitePath(path).code)!;
  if (where === 'menu') {
    return (
      <div className="ps-lang is-menu" role="group" aria-label={current.switcherLabel}>
        <span className="ps-lang-label">{current.switcherLabel}</span>
        <LanguageLinks path={path} languages={languages} />
      </div>
    );
  }
  return (
    <details
      className="ps-lang is-bar"
      data-label={isStatic ? current.switcherLabel : undefined}
      ref={details}
      onToggle={(event) => setExpanded(event.currentTarget.open)}
    >
      <summary aria-label={`${current.switcherLabel}: ${current.name}`}>{current.name}</summary>
      {expanded || isStatic ? (
        <div className="ps-lang-list">
          <LanguageLinks path={path} languages={languages} />
        </div>
      ) : null}
    </details>
  );
}
