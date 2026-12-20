import React from 'react';
import { SITE_ORIGIN } from '../../../shared/aeoSurface';
import {
  LEGAL_DOCS,
  LEGAL_PACK_PUBLISHED_AT,
  LEGAL_PACK_VERSION,
  legalPath,
  type LegalDocSlug,
} from '../../../shared/legalRegistry';
import { localizedPath } from '../../../shared/siteLanguages';
import { LegalSectionView } from './LegalDocumentPage';
import {
  formatPublishedAtEn,
  LEGAL_CONTENT_EN,
  LEGAL_META_EN,
  LEGAL_PAGE_TEXT_EN,
} from './legalContentEn';

/** Schema.org graph of an English legal page: same dates and version as the Russian one. */
export function englishLegalStructuredData(slug: LegalDocSlug) {
  const meta = LEGAL_META_EN[slug];
  const url = `${SITE_ORIGIN}${localizedPath(legalPath(slug), 'en')}`;
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        name: meta.title,
        description: meta.description,
        url,
        inLanguage: 'en',
        datePublished: LEGAL_PACK_PUBLISHED_AT,
        dateModified: LEGAL_PACK_PUBLISHED_AT,
        version: LEGAL_PACK_VERSION,
        isPartOf: { '@type': 'WebSite', name: 'OpenQareer', url: `${SITE_ORIGIN}/en/` },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'OpenQareer', item: `${SITE_ORIGIN}/en/` },
          { '@type': 'ListItem', position: 2, name: meta.title, item: url },
        ],
      },
    ],
  };
}

/** An English legal document: a static page inside the English shell, no app code. */
export function EnglishLegalDocument({ slug }: { readonly slug: LegalDocSlug }) {
  const meta = LEGAL_META_EN[slug];
  const text = LEGAL_PAGE_TEXT_EN;
  return (
    <div className="legal-layout">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(englishLegalStructuredData(slug)) }}
      />
      <div className="ps-wrap legal-main">
        <article className="legal-document">
          <h1>{meta.title}</h1>
          <p className="legal-meta">
            {text.version} {LEGAL_PACK_VERSION} · {text.published}{' '}
            {formatPublishedAtEn(LEGAL_PACK_PUBLISHED_AT)}
          </p>
          <p>
            {text.notice}{' '}
            <a href={legalPath(slug)} hrefLang="ru" lang="ru">
              {text.noticeLink}
            </a>
            {text.noticeEnd}
          </p>
          {LEGAL_CONTENT_EN[slug].map((section) => (
            <LegalSectionView key={section.heading} section={section} />
          ))}
        </article>
        <nav className="legal-nav" aria-label={text.navLabel}>
          <strong>{text.allDocuments}</strong>
          <ul>
            {LEGAL_DOCS.map((doc) => (
              <li key={doc.slug}>
                {doc.slug === slug ? (
                  <span aria-current="page">{LEGAL_META_EN[doc.slug].title}</span>
                ) : (
                  <a href={localizedPath(legalPath(doc.slug), 'en')}>
                    {LEGAL_META_EN[doc.slug].title}
                  </a>
                )}
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
