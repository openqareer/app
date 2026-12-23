import React from 'react';
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle,
  Coins,
  Compass,
  DownloadSimple,
  FileText,
  Infinity as InfinityIcon,
  ListMagnifyingGlass,
  LockKey,
  Microphone,
  PaperPlaneTilt,
  Robot,
} from '@phosphor-icons/react';
import { DocCrumbs, PageLink, PublicDocShell, type DocPageProps } from './PublicDocShell';
import { SiteLink } from './SiteLink';
import {
  ABOUT_METHOD_HREF,
  ABOUT_TOOLS_ORDER,
  AUTHOR_MATERIALS_LABEL,
  AUTHOR_TITLE,
  LINKEDIN_LABEL,
  aboutArticles,
  aboutBenefits,
  aboutControl,
  aboutEnd,
  aboutFacts,
  aboutFaqItems,
  aboutFaqTitle,
  aboutFounderTitle,
  aboutLabel,
  aboutLead,
  aboutMethodLabel,
  aboutTitle,
  aboutToolsHead,
  aboutTrust,
  aboutWho,
  authorBio,
  authorName,
  authorPhotoAlt,
  authorRole,
  type AboutLink,
  type AboutPoint,
} from './aboutContent';
import { homeTools, shownTools, type HomeTool } from './landingHomeContent';
import { TOOL_ICONS } from './homeToolIcons';
import { aboutStructuredData, authorStructuredData } from './aboutStructuredData';
import { SUPPORT_EMAIL, TELEGRAM_BOT_URL } from './publicSiteContent';
import { isAbroad, pageHref } from './pageHref';
import { AUTHOR, AUTHOR_CARD_PHOTO_PATH, AUTHOR_PAGE_PATH } from '../../../shared/author';
import { BLOG_POSTS, BLOG_ROOT, blogPath } from '../../../shared/blog';
import { GUIDES, GUIDES_ROOT, guidePath } from '../../../shared/guides';
import { LEGAL_DOCS, legalPath, type LegalDocSlug } from '../../../shared/legalRegistry';
import { t } from '../../../shared/i18n/t';

const SIGNUP_ABOUT = '/signup?from=about';
const SIGNUP_ABOUT_FREE = '/signup?from=about-free';
const SIGNUP_ABOUT_END = '/signup?from=about-end';

type Navigate = (path: string) => void;
type IconType = React.ElementType;

/** Point titles end with a full stop in the approved copy; a card title does not. */
function cardTitle(title: string): string {
  return title.replace(/\.$/u, '');
}

const FACT_ICONS: readonly IconType[] = [InfinityIcon, PaperPlaneTilt, CalendarCheck];
const BENEFIT_ICONS: readonly IconType[] = [
  Compass,
  Coins,
  ListMagnifyingGlass,
  FileText,
  Microphone,
  Robot,
];
const CONTROL_ICONS: readonly IconType[] = [PaperPlaneTilt, CheckCircle, LockKey, DownloadSimple];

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

/** Landing-style head: the title on the left, the lead on the right. */
function SplitHead({
  title,
  lead,
  more,
}: Readonly<{ title: string; lead?: string; more?: string }>) {
  return (
    <div className={lead ? 'pg-sh' : 'pg-sh is-one'}>
      <h2>{title}</h2>
      {lead ? (
        <div>
          <p>{lead}</p>
          {more ? <p>{more}</p> : null}
        </div>
      ) : null}
    </div>
  );
}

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
      <PageLink to={to} className={`pg-btn is-primary${size} ps-guest`} onNavigate={onNavigate}>
        {label}
      </PageLink>
      <PageLink to="/app" className={`pg-btn is-primary${size} ps-member`} onNavigate={onNavigate}>
        {t('Открыть кабинет')}
      </PageLink>
    </>
  );
}

function LinkChips({ links }: Readonly<{ links: readonly AboutLink[] }>) {
  const own = ownLinks(links);
  if (own.length === 0) return null;
  return (
    <p className="ab-chips">
      {own.map((link) => (
        <a className="ab-chip" href={link.href} key={link.href}>
          {link.label}
          <ArrowRight size={16} className="pg-icon" aria-hidden="true" />
        </a>
      ))}
    </p>
  );
}

/** Ссылки, которые есть на языке страницы, с адресами этого языка. */
function ownLinks(links: readonly AboutLink[]): readonly AboutLink[] {
  return links.flatMap((link) => {
    const href = pageHref(link.href);
    return href ? [{ ...link, href }] : [];
  });
}

/** Icon tile + title + text: the landing's tool-card layout for benefits and guarantees. */
function Cards({
  items,
  icons,
  className,
}: Readonly<{ items: readonly AboutPoint[]; icons?: readonly IconType[]; className: string }>) {
  return (
    <ul className={`ab-cards ${className}`}>
      {items.map((item, index) => {
        const Icon = icons?.[index];
        return (
          <li className={Icon ? 'ab-card has-icon' : 'ab-card'} key={item.title}>
            {Icon ? (
              <span className="ib">
                <Icon size={22} aria-hidden="true" />
              </span>
            ) : null}
            <h3>{cardTitle(item.title)}</h3>
            <p>{item.text}</p>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Card with the author's photo, name, role and bio. The photo is a square the
 * CSS holds at a fixed size, so a later 800 px replacement needs no layout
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
        alt={authorPhotoAlt()}
        width={144}
        height={144}
        loading="lazy"
        decoding="async"
      />
      <div className="pg-author-body">
        <h3>{authorName()}</h3>
        <p className="pg-author-role">{authorRole()}</p>
        <p>{authorBio()}</p>
        <p className="pg-author-links">
          <a className="pg-link" href={AUTHOR.linkedin} rel="author noopener">
            {LINKEDIN_LABEL}
          </a>
          {linkToPage && pageHref(AUTHOR_PAGE_PATH) ? (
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

function Articles() {
  const { lead, links } = aboutArticles();
  const own = ownLinks(links);
  if (own.length === 0) return null;
  return (
    <div className="ab-articles">
      <p className="pg-small">{lead}</p>
      <ul>
        {own.map((link) => (
          <li key={link.href}>
            <a className="ab-article" href={link.href}>
              {link.label}
              <ArrowRight size={16} className="pg-icon" aria-hidden="true" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

interface ContactRow {
  readonly href: string;
  readonly value: string;
  readonly label?: string;
  readonly rel?: string;
}

function RowGroup({ title, rows }: Readonly<{ title: string; rows: readonly ContactRow[] }>) {
  return (
    <div>
      <h3>{title}</h3>
      <ul className="ab-rows">
        {rows.map((row) => (
          <li key={row.href}>
            <a href={row.href} rel={row.rel}>
              {row.label ? <span>{row.label}</span> : null}
              <b>{row.value}</b>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function legalTitle(slug: LegalDocSlug, russian: string): string {
  if (!isAbroad()) return russian;
  const titles: Readonly<Record<LegalDocSlug, () => string>> = {
    terms: () => t('Пользовательское соглашение'),
    privacy: () => t('Политика обработки персональных данных'),
    consent: () => t('Согласие на обработку персональных данных'),
    disclaimer: () => t('Дисклеймер'),
  };
  return titles[slug]();
}

/** Строки, которым есть куда вести на языке страницы. */
function ownRows(rows: readonly ContactRow[]): readonly ContactRow[] {
  return rows.flatMap((row) => {
    // Почта и профиль LinkedIn одни на всех языках; Telegram и разделы — по языку, как в подвале.
    if (row.href.startsWith('mailto:') || row.href === AUTHOR.linkedin) return [row];
    const href = pageHref(row.href);
    return href ? [{ ...row, href }] : [];
  });
}

function contactRows(): readonly ContactRow[] {
  return ownRows([
    { href: `mailto:${SUPPORT_EMAIL}`, label: t('Почта поддержки'), value: SUPPORT_EMAIL },
    { href: TELEGRAM_BOT_URL, label: t('Telegram-бот'), value: '@openqareer_bot', rel: 'noopener' },
    { href: AUTHOR.linkedin, label: t('Автор'), value: LINKEDIN_LABEL, rel: 'author noopener' },
  ]);
}

function Contacts() {
  return (
    <div className="ab-contacts">
      <RowGroup title={t('Связаться')} rows={contactRows()} />
      <RowGroup
        title={t('Помощь')}
        rows={ownRows([
          { href: '/support', value: t('Поддержка') },
          { href: '/faq', value: t('Вопросы и ответы') },
        ])}
      />
      <RowGroup
        title={t({ id: 'site.legal', message: 'Документы' })}
        rows={ownRows(
          LEGAL_DOCS.map((doc) => ({
            href: legalPath(doc.slug),
            value: legalTitle(doc.slug, doc.title),
          })),
        )}
      />
    </div>
  );
}

/** На русской — инструменты в своём порядке; на других языках — тот же ряд, что на главной. */
function aboutTools(): readonly HomeTool[] {
  if (isAbroad()) return shownTools();
  const byHref = new Map(homeTools().map((tool) => [tool.href, tool]));
  return ABOUT_TOOLS_ORDER.flatMap((href) => byHref.get(href) ?? []);
}

function Tools() {
  return (
    <div className="tools">
      {aboutTools().map((tool) => {
        const Icon = TOOL_ICONS[tool.icon];
        return (
          <a className="tool" href={tool.href} key={tool.href}>
            <span className="ib">
              <Icon size={22} aria-hidden="true" />
            </span>
            <h3>
              {tool.title}
              <ArrowRight size={16} className="ic" aria-hidden="true" />
            </h3>
            <p>{tool.text}</p>
          </a>
        );
      })}
    </div>
  );
}

function AnswerLink({ part }: Readonly<{ part: AboutLink }>) {
  const href = pageHref(part.href);
  return href ? <a href={href}>{part.label}</a> : <>{part.label}</>;
}

function FaqList() {
  return (
    <div className="faq">
      {aboutFaqItems().map((item) => (
        <details className="q" key={item.question}>
          <summary>{item.question}</summary>
          <div className="a">
            <p>
              {item.answer.map((part) =>
                typeof part === 'string' ? (
                  <React.Fragment key={part}>{part}</React.Fragment>
                ) : (
                  <AnswerLink part={part} key={part.label} />
                ),
              )}
            </p>
          </div>
        </details>
      ))}
    </div>
  );
}

function Facts() {
  return (
    <ul className="ab-facts">
      {aboutFacts().map((fact, index) => {
        const Icon = FACT_ICONS[index] ?? InfinityIcon;
        return (
          <li key={fact.title}>
            <span className="ib">
              <Icon size={22} aria-hidden="true" />
            </span>
            <b>{fact.title}</b>
            <span>{fact.text}</span>
          </li>
        );
      })}
    </ul>
  );
}

function MethodLink() {
  const href = pageHref(ABOUT_METHOD_HREF);
  if (!href) return null;
  return (
    <a className="pg-link" href={href}>
      {aboutMethodLabel()}
    </a>
  );
}

function Hero({ onNavigate }: Readonly<{ onNavigate: Navigate }>) {
  return (
    <section className="pg-hero is-short ab-hero">
      <div className="ps-wrap ab-hero-grid">
        <div>
          <span className="pg-eyebrow">{aboutLabel()}</span>
          <h1>{t('О проекте OpenQareer')}</h1>
          <p className="pg-lead">{aboutLead()}</p>
          <div className="pg-actions">
            <SessionCta onNavigate={onNavigate} to={SIGNUP_ABOUT} label={t('Найти роль')} large />
            <MethodLink />
          </div>
        </div>
        <Facts />
      </div>
    </section>
  );
}

function Section({
  title,
  lead,
  more,
  first,
  children,
}: Readonly<{
  title: string;
  lead?: string;
  more?: string;
  first?: boolean;
  children: React.ReactNode;
}>) {
  return (
    <section className={first ? 'pg-sec is-first' : 'pg-sec'}>
      <div className="ps-wrap">
        <SplitHead title={title} lead={lead} more={more} />
        {children}
      </div>
    </section>
  );
}

function ValueSections({ onNavigate }: Readonly<{ onNavigate: Navigate }>) {
  const who = aboutWho();
  const benefits = aboutBenefits();
  const trust = aboutTrust();
  return (
    <>
      <Section title={who.title} lead={who.lead} more={who.text} first>
        <ol className="how" aria-label={who.stepsTitle.replace(/:$/u, '')}>
          {who.steps.map((step, index) => (
            <li key={step.title}>
              <span className="n">{String(index + 1).padStart(2, '0')}</span>
              <h3>{cardTitle(step.title)}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
      </Section>
      <Section title={benefits.title} lead={benefits.lead}>
        <Cards items={benefits.items} icons={BENEFIT_ICONS} className="is-3" />
        <div className="pg-actions ab-after">
          <p className="pg-small">{benefits.proof}</p>
          <SessionCta
            onNavigate={onNavigate}
            to={SIGNUP_ABOUT_FREE}
            label={t('Начать бесплатно')}
          />
          <PageLink to="/tariffs" className="pg-btn" onNavigate={onNavigate}>
            {t({ id: 'site.pricing', message: 'Тарифы' })}
          </PageLink>
        </div>
      </Section>
      <Section title={trust.title} lead={trust.lead}>
        <Cards items={trust.items} className="is-4 is-plain" />
        <LinkChips links={trust.links} />
      </Section>
    </>
  );
}

function TrustSections({ onNavigate }: Readonly<{ onNavigate: Navigate }>) {
  const control = aboutControl();
  const tools = aboutToolsHead();
  return (
    <>
      <Section title={aboutFounderTitle()}>
        <div className="ab-founder">
          <AuthorCard onNavigate={onNavigate} linkToPage />
          <Articles />
        </div>
      </Section>
      <Section title={control.title} lead={control.lead}>
        <Cards items={control.items} icons={CONTROL_ICONS} className="is-4" />
        {control.note ? <p className="pg-small">{control.note}</p> : null}
      </Section>
      <Section title={tools.title} lead={tools.lead}>
        <Tools />
      </Section>
      <Section title={aboutFaqTitle()}>
        <FaqList />
      </Section>
      <Section title={t('Контакты и документы')}>
        <Contacts />
      </Section>
    </>
  );
}

export function AboutPage({ onNavigate, signedIn, isAdmin }: DocPageProps) {
  const end = aboutEnd();
  return (
    <PublicDocShell
      onNavigate={onNavigate}
      signedIn={signedIn}
      isAdmin={isAdmin}
      title={aboutTitle()}
      structuredData={aboutStructuredData()}
    >
      <div className="ab">
        <DocCrumbs current={t('О проекте')} onNavigate={onNavigate} />
        <Hero onNavigate={onNavigate} />
        <ValueSections onNavigate={onNavigate} />
        <TrustSections onNavigate={onNavigate} />
        <section className="pg-sec ab-end">
          <div className="ps-wrap">
            <h2>{end.title}</h2>
            <p>{end.text}</p>
            <div className="pg-actions">
              <SessionCta
                onNavigate={onNavigate}
                to={SIGNUP_ABOUT_END}
                label={t('Найти роль')}
                large
              />
            </div>
          </div>
        </section>
      </div>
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
