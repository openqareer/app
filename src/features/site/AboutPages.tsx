import React from 'react';
import { ArrowRight } from '@phosphor-icons/react';
import { DocCrumbs, PublicDocShell, type DocPageProps } from './PublicDocShell';
import { SiteLink } from './SiteLink';
import {
  ABOUT_CAPABILITIES,
  ABOUT_LEAD,
  ABOUT_PRINCIPLES,
  ABOUT_TITLE,
  AUTHOR_MATERIALS_LABEL,
  AUTHOR_PHOTO_ALT,
  AUTHOR_TITLE,
  LINKEDIN_LABEL,
} from './aboutContent';
import { aboutStructuredData, authorStructuredData } from './aboutStructuredData';
import { SUPPORT_EMAIL, TELEGRAM_BOT_URL } from './publicSiteContent';
import {
  AUTHOR,
  AUTHOR_BIO,
  AUTHOR_CARD_PHOTO_PATH,
  AUTHOR_PAGE_PATH,
  AUTHOR_ROLE,
} from '../../../shared/author';
import { BLOG_POSTS, BLOG_ROOT, blogPath } from '../../../shared/blog';
import { GUIDES, GUIDES_ROOT, guidePath } from '../../../shared/guides';
import { LEGAL_DOCS, legalPath } from '../../../shared/legalRegistry';

function SectionHead({ id, title }: Readonly<{ id?: string; title: string }>) {
  return (
    <div className="pg-sh is-one" id={id}>
      <h2>{title}</h2>
    </div>
  );
}

/**
 * Card with the author's photo, name, role and bio. The photo is a square the
 * CSS scales to a fixed size, so a later 800 px replacement needs no layout
 * change.
 */
function AuthorCard({
  onNavigate,
  linkToPage,
}: Readonly<{ onNavigate: (path: string) => void; linkToPage: boolean }>) {
  return (
    <article className="pg-author">
      <img
        className="pg-author-photo"
        src={AUTHOR_CARD_PHOTO_PATH}
        alt={AUTHOR_PHOTO_ALT}
        width={100}
        height={100}
        loading="lazy"
        decoding="async"
      />
      <div className="pg-author-body">
        <h3>{AUTHOR.name}</h3>
        <p className="pg-author-role">{AUTHOR_ROLE}</p>
        <p>{AUTHOR_BIO}</p>
        <p className="pg-author-links">
          <a className="pg-link" href={AUTHOR.linkedin} rel="author noopener">
            {LINKEDIN_LABEL}
          </a>
          {linkToPage ? (
            <SiteLink className="pg-link" to={AUTHOR_PAGE_PATH} onNavigate={onNavigate}>
              {AUTHOR_MATERIALS_LABEL}
              <ArrowRight size={16} className="pg-icon" aria-hidden="true" />
            </SiteLink>
          ) : null}
        </p>
      </div>
    </article>
  );
}

function Principles() {
  return (
    <ul className="pg-points">
      {ABOUT_PRINCIPLES.map((item) => (
        <li key={item.text}>
          {item.text}
          {item.link ? (
            <>
              {' '}
              <a className="pg-link" href={item.link.href}>
                {item.link.label}
              </a>
            </>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

function Contacts() {
  return (
    <ul className="pg-points">
      <li>
        Почта поддержки:{' '}
        <a className="pg-link" href={`mailto:${SUPPORT_EMAIL}`}>
          {SUPPORT_EMAIL}
        </a>
      </li>
      <li>
        Telegram-бот:{' '}
        <a className="pg-link" href={TELEGRAM_BOT_URL} rel="noopener">
          @openqareer_bot
        </a>
      </li>
      <li>
        Документы:{' '}
        {LEGAL_DOCS.map((doc, index) => (
          <React.Fragment key={doc.slug}>
            {index > 0 ? ', ' : null}
            <a className="pg-link" href={legalPath(doc.slug)}>
              {doc.title}
            </a>
          </React.Fragment>
        ))}
      </li>
    </ul>
  );
}

export function AboutPage({ onNavigate, signedIn, isAdmin }: DocPageProps) {
  return (
    <PublicDocShell
      onNavigate={onNavigate}
      signedIn={signedIn}
      isAdmin={isAdmin}
      title={ABOUT_TITLE}
      structuredData={aboutStructuredData()}
    >
      <DocCrumbs current="О проекте" onNavigate={onNavigate} />
      <section className="pg-hero is-short">
        <div className="ps-wrap">
          <h1>О проекте openqareer</h1>
          <p className="pg-lead">{ABOUT_LEAD}</p>
        </div>
      </section>
      <section className="pg-sec is-first">
        <div className="ps-wrap">
          <SectionHead title="Что делает сервис" />
          <ul className="pg-points">
            {ABOUT_CAPABILITIES.map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
        </div>
      </section>
      <section className="pg-sec">
        <div className="ps-wrap">
          <SectionHead title="Кто стоит за проектом" />
          <AuthorCard onNavigate={onNavigate} linkToPage />
        </div>
      </section>
      <section className="pg-sec">
        <div className="ps-wrap">
          <SectionHead title="Принципы" />
          <Principles />
        </div>
      </section>
      <section className="pg-sec">
        <div className="ps-wrap">
          <SectionHead title="Контакты и документы" />
          <Contacts />
        </div>
      </section>
    </PublicDocShell>
  );
}

interface Material {
  readonly href: string;
  readonly title: string;
  readonly publishedAt: string;
}

const DATE_FORMAT = new Intl.DateTimeFormat('ru-RU', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

function byNewest(items: readonly Material[]): Material[] {
  return [...items].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

/** Every blog post and guide, newest first. */
export function authorMaterials(): { blog: Material[]; guides: Material[] } {
  return {
    blog: byNewest(
      BLOG_POSTS.map((post) => ({
        href: blogPath(post.slug),
        title: post.h1,
        publishedAt: post.publishedAt,
      })),
    ),
    guides: byNewest(
      GUIDES.map((guide) => ({
        href: guidePath(guide.slug),
        title: guide.h1,
        publishedAt: guide.publishedAt,
      })),
    ),
  };
}

function MaterialList({ items }: Readonly<{ items: readonly Material[] }>) {
  return (
    <ul className="pg-materials">
      {items.map((item) => (
        <li key={item.href}>
          <a className="pg-link" href={item.href}>
            {item.title}
          </a>
          <time className="pg-small" dateTime={item.publishedAt}>
            {DATE_FORMAT.format(new Date(`${item.publishedAt}T00:00:00Z`))}
          </time>
        </li>
      ))}
    </ul>
  );
}

export function AuthorPage({ onNavigate, signedIn, isAdmin }: DocPageProps) {
  const { blog, guides } = authorMaterials();
  return (
    <PublicDocShell
      onNavigate={onNavigate}
      signedIn={signedIn}
      isAdmin={isAdmin}
      title={AUTHOR_TITLE}
      structuredData={authorStructuredData()}
    >
      <DocCrumbs current={AUTHOR.name} onNavigate={onNavigate} />
      <section className="pg-hero is-short">
        <div className="ps-wrap">
          <h1>{AUTHOR.name}</h1>
          <AuthorCard onNavigate={onNavigate} linkToPage={false} />
        </div>
      </section>
      <section className="pg-sec">
        <div className="ps-wrap">
          <SectionHead title={`Блог, ${blog.length}`} />
          <MaterialList items={blog} />
          <p className="pg-small">
            <a className="pg-link" href={BLOG_ROOT}>
              Все статьи блога
            </a>
          </p>
        </div>
      </section>
      <section className="pg-sec">
        <div className="ps-wrap">
          <SectionHead title={`Материалы для кандидата, ${guides.length}`} />
          <MaterialList items={guides} />
          <p className="pg-small">
            <a className="pg-link" href={GUIDES_ROOT}>
              Все материалы для кандидата
            </a>
          </p>
        </div>
      </section>
    </PublicDocShell>
  );
}
