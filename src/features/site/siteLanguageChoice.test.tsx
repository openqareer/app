// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it } from 'vitest';
import { SITE_LANGUAGES } from '../../../shared/siteLanguages';
import { renderLanguageSwitcherHtml } from '../../../shared/publicSiteChrome';
import { rememberSiteLanguage } from './siteLanguageCookie';
import { SiteLanguageSwitcher } from './SiteLanguageSwitcher';
import { SiteLanguageListContext, SitePathContext } from './siteLanguageContext';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const cookies = () => document.cookie.split('; ').filter(Boolean).sort();
const link = (lang: string) => document.querySelector<HTMLAnchorElement>(`a[lang="${lang}"]`)!;
/** jsdom не умеет переходить по ссылке. */
const stay = (event: Event) => event.preventDefault();

afterEach(() => {
  for (const name of ['oq_lang', 'oq_site_lang']) document.cookie = `${name}=; Path=/; Max-Age=0`;
  document.body.innerHTML = '';
  document.removeEventListener('click', stay);
});

describe('B874: выбор языка переключателем', () => {
  it('щелчок в шапке приложения запоминает выбор, «Русский» его заменяет', () => {
    const host = document.body.appendChild(document.createElement('div'));
    const root = createRoot(host);
    act(() =>
      root.render(
        <SiteLanguageListContext.Provider value={SITE_LANGUAGES}>
          <SitePathContext.Provider value="/tariffs">
            <SiteLanguageSwitcher />
          </SitePathContext.Provider>
        </SiteLanguageListContext.Provider>,
      ),
    );
    const details = host.querySelector('details')!;
    act(() => {
      details.open = true;
      details.dispatchEvent(new Event('toggle'));
    });
    document.addEventListener('click', stay);
    act(() => link('de').click());
    expect(cookies()).toEqual(['oq_lang=de', 'oq_site_lang=de']);
    act(() => link('ru').click());
    expect(cookies()).toContain('oq_site_lang=ru');
    act(() => root.unmount());
  });

  it('щелчок на странице без приложения запоминает выбор', () => {
    document.body.innerHTML = renderLanguageSwitcherHtml(SITE_LANGUAGES, '/en');
    const src = /<script src="\/(assets\/oq-lang-\d+\.js)"/u.exec(document.body.innerHTML)![1]!;
    new Function(readFileSync(`public/${src}`, 'utf8'))();
    document.addEventListener('click', stay);
    link('pt-BR').click();
    expect(cookies()).toEqual(['oq_lang=pt-BR', 'oq_site_lang=pt-BR']);
  });

  it('на русской странице без пары «Русский» никуда не уводит', () => {
    document.body.innerHTML = renderLanguageSwitcherHtml(SITE_LANGUAGES, '/reports/monthly');
    expect(link('ru').getAttribute('href')).toBe('');
    expect(link('ru').getAttribute('aria-current')).toBe('true');
    expect(link('de').getAttribute('href')).toBe('/de');
  });

  it('страница входа на языке выбором не считается', () => {
    rememberSiteLanguage('en');
    expect(cookies()).toEqual(['oq_lang=en']);
  });
});
