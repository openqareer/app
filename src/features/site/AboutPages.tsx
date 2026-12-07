import React from 'react';
import { ArrowRight } from '@phosphor-icons/react';
import { DocCrumbs, PublicDocShell, type DocPageProps } from './PublicDocShell';
import { SiteLink } from './SiteLink';
import {
  ABOUT_ARTICLES,
  ABOUT_BENEFITS,
  ABOUT_CONTROL,
  ABOUT_END,
  ABOUT_FAQ_ITEMS,
  ABOUT_FAQ_TITLE,
  ABOUT_FOUNDER_TITLE,
  ABOUT_LABEL,
  ABOUT_LEAD,
  ABOUT_METHOD_HREF,
  ABOUT_METHOD_LABEL,
  ABOUT_TITLE,
  ABOUT_TOOLS,
  ABOUT_TRUST,
  ABOUT_WHO,
  AUTHOR_MATERIALS_LABEL,
  AUTHOR_PHOTO_ALT,
  AUTHOR_TITLE,
  LINKEDIN_LABEL,
  type AboutLink,
  type AboutPoint,
} from './aboutContent';
import { HOME_TOOLS } from './landingHomeContent';
import { aboutStructuredData, authorStructuredData } from './aboutStructuredData';
import { SUPPORT_EMAIL, TELEGRAM_BOT_URL } from './publicSiteContent';

const SIGNUP_ABOUT = '/signup?from=about';
const SIGNUP_ABOUT_FREE = '/signup?from=about-free';
const SIGNUP_ABOUT_END = '/signup?from=about-end';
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

function SectionHead({ title, lead }: Readonly<{ title: string; lead?: string }>) {
  return (
    <div className="pg-sh is-one">
      <div>
        <h2>{title}</h2>
        {lead ? <p>{lead}</p> : null}
      </div>
    </div>
  );
}

type Navigate = (path: string) => void;

/** Both variants are in the markup; CSS shows one by the session mark on <html>. */
function SessionCta({
  onNavigate,
  to,
  label,
  large,
}: Readonly<{ onNavigate: Navigate; to: string; label: string; large?: boolean }>) {
  const size = large ? ' is-lg' : '';
  return (
    <>
      <SiteLink to={to} className={`pg-btn is-primary${size} ps-guest`} onNavigate={onNavigate}>
        {label}
      </SiteLink>
      <SiteLink to="/app" className={`pg-btn is-primary${size} ps-member`} onNavigate={onNavigate}>
        Открыть кабинет
      </SiteLink>
    </>
  );
}

function PointList({
  items,
  ordered,
}: Readonly<{ items: readonly AboutPoint[]; ordered?: boolean }>) {
  const rows = items.map((item) => (
    <li key={item.title}>
      <strong>{item.title}</strong> {item.text}
    </li>
  ));
  return ordered ? <ol className="pg-points">{rows}</ol> : <ul className="pg-points">{rows}</ul>;
}

function LinkRow({ links }: Readonly<{ links: readonly AboutLink[] }>) {
  return (
    <p className="pg-author-links">
      {links.map((link) => (
        <a className="pg-link" href={link.href} key={link.href}>
          {link.label}
        </a>
      ))}
    </p>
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
        Автор:{' '}
        <a className="pg-link" href={AUTHOR.linkedin} rel="author noopener">
          {LINKEDIN_LABEL}
        </a>
      </li>
      <li>
        Помощь:{' '}
        <a className="pg-link" href="/support">
          Поддержка
        </a>
        ,{' '}
        <a className="pg-link" href="/faq">
          Вопросы и ответы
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

function Tools() {
  const byHref = new Map(HOME_TOOLS.map((tool) => [tool.href, tool]));
  return (
    <div className="pg-tools">
      {ABOUT_TOOLS.order.flatMap((href) => {
        const tool = byHref.get(href);
        return tool
          ? [
              <a className="pg-tool" href={tool.href} key={tool.href}>
                <h3>
                  {tool.title}
                  <ArrowRight size={16} className="pg-icon" aria-hidden="true" />
                </h3>
                <p>{tool.text}</p>
              </a>,
            ]
          : [];
      })}
    </div>
  );
}

function FaqList() {
  return (
    <div className="pg-faq-list">
      {ABOUT_FAQ_ITEMS.map((item) => (
        <div className="pg-faq-item" key={item.question}>
          <h3>{item.question}</h3>
          <p>
            {item.answer.map((part) =>
              typeof part === 'string' ? (
                <React.Fragment key={part}>{part}</React.Fragment>
              ) : (
                <a className="pg-link" href={part.href} key={part.label}>
                  {part.label}
                </a>
              ),
            )}
          </p>
        </div>
      ))}
    </div>
  );
}

function Hero({ onNavigate }: Readonly<{ onNavigate: Navigate }>) {
  return (
    <section className="pg-hero is-short">
      <div className="ps-wrap">
        <span className="pg-eyebrow">{ABOUT_LABEL}</span>
        <h1>О проекте openqareer</h1>
        <p className="pg-lead">{ABOUT_LEAD}</p>
        <div className="pg-actions">
          <SessionCta onNavigate={onNavigate} to={SIGNUP_ABOUT} label="Найти роль" large />
          <a className="pg-link" href={ABOUT_METHOD_HREF}>
            {ABOUT_METHOD_LABEL}
          </a>
        </div>
      </div>
    </section>
  );
}

function Section({
  title,
  lead,
  first,
  children,
}: Readonly<{ title: string; lead?: string; first?: boolean; children: React.ReactNode }>) {
  return (
    <section className={first ? 'pg-sec is-first' : 'pg-sec'}>
      <div className="ps-wrap">
        <SectionHead title={title} lead={lead} />
        {children}
      </div>
    </section>
  );
}

function ValueSections({ onNavigate }: Readonly<{ onNavigate: Navigate }>) {
  return (
    <>
      <Section title={ABOUT_WHO.title} lead={ABOUT_WHO.lead} first>
        <p className="pg-text">{ABOUT_WHO.text}</p>
        <p className="pg-text">{ABOUT_WHO.stepsTitle}</p>
        <PointList items={ABOUT_WHO.steps} ordered />
      </Section>
      <Section title={ABOUT_BENEFITS.title} lead={ABOUT_BENEFITS.lead}>
        <PointList items={ABOUT_BENEFITS.items} />
        <p className="pg-small">{ABOUT_BENEFITS.proof}</p>
        <div className="pg-actions">
          <SessionCta onNavigate={onNavigate} to={SIGNUP_ABOUT_FREE} label="Начать бесплатно" />
          <SiteLink to="/tariffs" className="pg-btn" onNavigate={onNavigate}>
            Тарифы
          </SiteLink>
        </div>
      </Section>
      <Section title={ABOUT_TRUST.title} lead={ABOUT_TRUST.lead}>
        <PointList items={ABOUT_TRUST.items} />
        <LinkRow links={ABOUT_TRUST.links} />
      </Section>
    </>
  );
}

function TrustSections({ onNavigate }: Readonly<{ onNavigate: Navigate }>) {
  return (
    <>
      <Section title={ABOUT_FOUNDER_TITLE}>
        <AuthorCard onNavigate={onNavigate} linkToPage />
        <p className="pg-small">{ABOUT_ARTICLES.lead}</p>
        <LinkRow links={ABOUT_ARTICLES.links} />
      </Section>
      <Section title={ABOUT_CONTROL.title} lead={ABOUT_CONTROL.lead}>
        <PointList items={ABOUT_CONTROL.items} />
        <p className="pg-small">{ABOUT_CONTROL.note}</p>
      </Section>
      <Section title={ABOUT_TOOLS.title} lead={ABOUT_TOOLS.lead}>
        <Tools />
      </Section>
      <Section title={ABOUT_FAQ_TITLE}>
        <FaqList />
      </Section>
      <Section title="Контакты и документы">
        <Contacts />
      </Section>
    </>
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
      <Hero onNavigate={onNavigate} />
      <ValueSections onNavigate={onNavigate} />
      <TrustSections onNavigate={onNavigate} />
      <Section title={ABOUT_END.title} lead={ABOUT_END.text}>
        <div className="pg-actions">
          <SessionCta onNavigate={onNavigate} to={SIGNUP_ABOUT_END} label="Найти роль" large />
        </div>
      </Section>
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
