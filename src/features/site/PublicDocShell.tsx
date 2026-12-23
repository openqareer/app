import React from 'react';
import { SiteLink } from './SiteLink';
import { PublicFooter, PublicHeader } from './PublicSiteChrome';
import { isAbroad, pageHref } from './pageHref';
import { t } from '../../../shared/i18n/t';
import type { PublicSection } from '../../../shared/publicSiteChrome';

export interface DocPageProps {
  readonly onNavigate: (path: string) => void;
  readonly signedIn?: boolean;
  readonly isAdmin?: boolean;
}

/**
 * B874: ссылка внутри сайта. На другом языке это обычная ссылка на адрес этого языка (словарь
 * встаёт при открытии страницы); когда такой страницы нет, ссылки нет.
 */
export function PageLink({
  to,
  className,
  onNavigate,
  children,
}: {
  readonly to: string;
  readonly className?: string;
  readonly onNavigate: (path: string) => void;
  readonly children: React.ReactNode;
}) {
  if (!isAbroad()) {
    return (
      <SiteLink to={to} className={className} onNavigate={onNavigate}>
        {children}
      </SiteLink>
    );
  }
  const href = pageHref(to);
  return href ? (
    <a href={href} className={className}>
      {children}
    </a>
  ) : null;
}

/**
 * JSON-LD на другом языке есть только там, где разметка собрана на языке страницы
 * (`translated`): у остальных страниц в ней русские тексты и адреса.
 */
export function StructuredData({
  data,
  translated = false,
}: {
  readonly data: Record<string, unknown>;
  readonly translated?: boolean;
}) {
  if ((isAbroad() && !translated) || Object.keys(data).length === 0) return null;
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</gu, '\\u003c') }}
    />
  );
}

/** Page frame of the mockup-built public documents (/faq, /tariffs). */
export function PublicDocShell({
  onNavigate,
  signedIn = false,
  isAdmin = false,
  title,
  structuredData,
  structuredDataTranslated,
  current,
  children,
}: DocPageProps & {
  readonly current?: PublicSection;
  readonly title: string;
  readonly structuredData: Record<string, unknown>;
  readonly structuredDataTranslated?: boolean;
  readonly children: React.ReactNode;
}) {
  React.useEffect(() => {
    document.title = title;
  }, [title]);
  return (
    <div className="ps">
      <a className="ps-skip" href="#main">
        {t('К содержимому')}
      </a>
      <StructuredData data={structuredData} translated={structuredDataTranslated} />
      <PublicHeader
        onNavigate={onNavigate}
        onLanding={false}
        signedIn={signedIn}
        isAdmin={isAdmin}
        current={current}
      />
      <main id="main" className="pg">
        {children}
      </main>
      <PublicFooter onNavigate={onNavigate} onLanding={false} signedIn={signedIn} />
    </div>
  );
}

export function DocCrumbs({
  current,
  onNavigate,
}: {
  readonly current: string;
  readonly onNavigate: (path: string) => void;
}) {
  return (
    <nav className="ps-wrap pg-crumbs" aria-label={t('Хлебные крошки')}>
      <PageLink to="/" onNavigate={onNavigate}>
        {t('Главная')}
      </PageLink>
      <span aria-hidden="true">/</span>
      <span>{current}</span>
    </nav>
  );
}
