import React from 'react';
import { BrandMark } from '../brand/BrandMark';
import { t } from '../../../shared/i18n/t';
import type { AuthLanguage, TranslatedAuthLanguage } from '../../../shared/authLanguagePath';
import { PublicFooter, PublicHeader } from './PublicSiteChrome';

/**
 * B574: on the web the sign-in, sign-up and recovery pages wear the site
 * header and footer; lazy, like the auth pages it frames.
 *
 * B874: на другом языке вокруг формы — шапка и подвал сайта на этом языке: ссылки только на
 * то, что на нём есть. Правовые тексты есть на русском и английском, поэтому ведут на английские.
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
  if (language !== 'ru') return <TranslatedFrame language={language}>{children}</TranslatedFrame>;
  return (
    <>
      <PublicHeader onNavigate={onNavigate} signedIn={signedIn} />
      {children}
      <PublicFooter onNavigate={onNavigate} signedIn={signedIn} />
    </>
  );
}

const LEGAL_SLUGS = ['terms', 'privacy', 'consent', 'disclaimer'] as const;

function TranslatedFooter({ home }: { readonly home: React.ReactNode }) {
  const labels = {
    terms: t('Оферта'),
    privacy: t('Политика обработки персональных данных'),
    consent: t('Согласие на обработку данных'),
    disclaimer: t('Отказ от ответственности'),
  };
  return (
    <footer className="ps-footer">
      <div className="ps-wrap ps-footer-grid">
        <div>{home}</div>
        <div className="ps-footer-group">
          <b>{t('Право')}</b>
          {LEGAL_SLUGS.map((slug) => (
            <a key={slug} href={`/en/legal/${slug}`} hrefLang="en">
              {labels[slug]}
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
  );
}

function translatedHome(language: TranslatedAuthLanguage) {
  return (
    <a href={`/${language}/`} className="ps-brand" aria-label={t('OpenQareer, главная')}>
      <BrandMark variant="lockup" size={26} />
    </a>
  );
}

/** B845: эта же шапка стоит в HTML страницы входа до загрузки приложения. */
export function TranslatedHeader({ language }: { readonly language: TranslatedAuthLanguage }) {
  return (
    <header className="ps-top">
      <div className="ps-wrap ps-top-row">
        {translatedHome(language)}
        <nav className="ps-nav" aria-label={t('Разделы сайта')}>
          <a href={`/${language}/tariffs`}>{t('Тарифы')}</a>
          <a href={`/${language}/faq`}>{t('Частые вопросы')}</a>
        </nav>
      </div>
    </header>
  );
}

function TranslatedFrame({
  language,
  children,
}: {
  readonly language: TranslatedAuthLanguage;
  readonly children: React.ReactNode;
}) {
  return (
    <>
      <TranslatedHeader language={language} />
      {children}
      <TranslatedFooter home={translatedHome(language)} />
    </>
  );
}
