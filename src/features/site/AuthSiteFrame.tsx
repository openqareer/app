import React from 'react';
import { BrandMark } from '../brand/BrandMark';
import { t } from '../../../shared/i18n/t';
import type { AuthLanguage } from '../../../shared/authLanguagePath';
import { PublicFooter, PublicHeader } from './PublicSiteChrome';

/**
 * B574: on the web the sign-in, sign-up and recovery pages wear the site
 * header and footer; lazy, like the auth pages it frames.
 *
 * B874: на английском вокруг формы — шапка и подвал английского сайта: ссылки только на
 * то, что на английском есть.
 */
export default function AuthSiteFrame({
  onNavigate,
  signedIn,
  language = 'ru',
  children,
}: {
  readonly onNavigate: (path: string) => void;
  readonly signedIn: boolean;
  readonly language?: AuthLanguage;
  readonly children: React.ReactNode;
}) {
  if (language === 'en') return <EnglishFrame>{children}</EnglishFrame>;
  return (
    <>
      <PublicHeader onNavigate={onNavigate} signedIn={signedIn} />
      {children}
      <PublicFooter onNavigate={onNavigate} signedIn={signedIn} />
    </>
  );
}

function EnglishFrame({ children }: { readonly children: React.ReactNode }) {
  const legal = [
    { slug: 'terms', label: t('Оферта') },
    { slug: 'privacy', label: t('Политика обработки персональных данных') },
    { slug: 'consent', label: t('Согласие на обработку данных') },
    { slug: 'disclaimer', label: t('Отказ от ответственности') },
  ];
  const home = (
    <a href="/en/" className="ps-brand" aria-label={t('OpenQareer, главная')}>
      <BrandMark variant="lockup" size={26} />
    </a>
  );
  return (
    <>
      <header className="ps-top">
        <div className="ps-wrap ps-top-row">
          {home}
          <nav className="ps-nav" aria-label={t('Разделы сайта')}>
            <a href="/en/tariffs">{t('Тарифы')}</a>
            <a href="/en/faq">{t('Частые вопросы')}</a>
          </nav>
        </div>
      </header>
      {children}
      <footer className="ps-footer">
        <div className="ps-wrap ps-footer-grid">
          <div>{home}</div>
          <div className="ps-footer-group">
            <b>{t('Право')}</b>
            {legal.map((item) => (
              <a key={item.slug} href={`/en/legal/${item.slug}`}>
                {item.label}
              </a>
            ))}
          </div>
          <div className="ps-footer-legal">
            <span>© {new Date().getFullYear()} OpenQareer</span>
            <span>support@openqareer.com</span>
            <button type="button" className="ps-footer-cookie" data-oq-consent-open="">
              {t('Настройки cookie')}
            </button>
          </div>
        </div>
      </footer>
    </>
  );
}
