/**
 * B874: шапка и подвал переведённых страниц. Та же разметка `ps-*`, что у
 * русских; ссылки только на то, что есть на этом языке. Страницы статические:
 * меню телефона раскрывает `oq-chrome-4.js`, переключатель — `oq-lang-2.js`.
 */
import React from 'react';
import { List } from '@phosphor-icons/react';
import { BrandMark } from '../../brand/BrandMark';
import { MENU_ID } from '../../../../shared/publicSiteChrome';
import { authHrefFor } from '../../../../shared/authLanguagePath';
import { localizedPath } from '../../../../shared/siteLanguages';
import type { TranslatedLanguageCode } from '../../../../shared/guides/localized';
import type { ChromeText } from './types';

/** Сюда пререндер вставляет переключатель языка: он тот же, что у серверных страниц. */
export const SWITCHER_SLOT = '%%LANGUAGE_SWITCHER%%';

export interface ShellProps {
  readonly code: TranslatedLanguageCode;
  readonly chrome: ChromeText;
  readonly hasBlog: boolean;
  readonly current?: 'pricing' | 'faq' | 'blog';
}

function navItems({ code, chrome, hasBlog }: ShellProps) {
  return [
    { id: 'pricing', label: chrome.pricing, href: localizedPath('/tariffs', code) },
    { id: 'faq', label: chrome.faq, href: localizedPath('/faq', code) },
    ...(hasBlog ? [{ id: 'blog', label: chrome.blog, href: localizedPath('/blog', code) }] : []),
  ];
}

function Brand({ code, chrome }: ShellProps) {
  return (
    <a href={localizedPath('/', code)} className="ps-brand" aria-label={chrome.brandLabel}>
      <BrandMark variant="lockup" size={26} />
    </a>
  );
}

function Header(props: ShellProps) {
  const { chrome, current } = props;
  return (
    <header className="ps-top">
      <div className="ps-wrap ps-top-row">
        <Brand {...props} />
        <nav className="ps-nav" aria-label={chrome.sections}>
          {navItems(props)
            .filter((item) => item.id !== 'blog')
            .map((item) => (
              <a
                key={item.id}
                href={item.href}
                aria-current={item.id === current ? 'page' : undefined}
              >
                {item.label}
              </a>
            ))}
        </nav>
        <div className="ps-top-actions">
          {SWITCHER_SLOT}
          <a href={authHrefFor('/login', props.code)} className="ps-btn is-cta ps-guest">
            {chrome.signIn}
          </a>
          <a href="/app" className="ps-btn is-cta ps-member">
            {chrome.openWorkspace}
          </a>
          <a href="/admin" className="ps-btn is-cta ps-admin">
            {chrome.admin}
          </a>
          <button
            type="button"
            className="ps-menu-btn"
            aria-label={chrome.menu}
            aria-expanded="false"
            aria-controls={MENU_ID}
            data-ps-menu=""
          >
            <List size={22} aria-hidden="true" />
          </button>
        </div>
      </div>
      <nav className="ps-menu" id={MENU_ID} aria-label={chrome.sections} hidden>
        <a href={authHrefFor('/login', props.code)} className="ps-menu-login ps-guest">
          {chrome.signIn}
        </a>
      </nav>
    </header>
  );
}

function Footer(props: ShellProps) {
  const { code, chrome } = props;
  const product = [
    ...navItems(props),
    { id: 'support', label: chrome.support, href: localizedPath('/support', code) },
    { id: 'about', label: chrome.about, href: localizedPath('/about', code) },
  ];
  const legal = ['terms', 'privacy', 'consent', 'disclaimer'];
  return (
    <footer className="ps-footer">
      <div className="ps-wrap ps-footer-grid">
        <div>
          <Brand {...props} />
          <p className="ps-footer-about">{chrome.footerAbout}</p>
        </div>
        <div className="ps-footer-group">
          <b>{chrome.product}</b>
          {product.map((item) => (
            <a key={item.id} href={item.href}>
              {item.label}
            </a>
          ))}
        </div>
        <div className="ps-footer-group">
          <b>{chrome.legal}</b>
          {legal.map((slug, index) => (
            <a key={slug} href={localizedPath(`/legal/${slug}`, 'en')} hrefLang="en">
              {chrome.legalLinks[index]}
            </a>
          ))}
        </div>
        <div className="ps-footer-legal">
          <span>© {new Date().getFullYear()} OpenQareer</span>
          <span>support@openqareer.com</span>
          <button type="button" className="ps-footer-cookie" data-oq-consent-open="">
            {chrome.cookieSettings}
          </button>
        </div>
      </div>
    </footer>
  );
}

export function LocalizedShell({
  children,
  mainClass,
  ...props
}: ShellProps & { readonly mainClass: string; readonly children: React.ReactNode }) {
  return (
    <div className="ps">
      <a className="ps-skip" href="#main">
        {props.chrome.skip}
      </a>
      <Header {...props} />
      <main id="main" className={mainClass}>
        {children}
      </main>
      <Footer {...props} />
    </div>
  );
}
