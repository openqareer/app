import React from 'react';
import { ArrowRight, MagnifyingGlass } from '@phosphor-icons/react';
import { DocCrumbs, PageLink, PublicDocShell, type DocPageProps } from './PublicDocShell';
import { faqCount, faqTopics, type FaqEntry, type FaqTopic } from './faqPageContent';
import { pageHref } from './pageHref';
import { t } from '../../../shared/i18n/t';
import { faqStructuredData } from './publicSiteStructuredData';
import {
  LANDING_STATS_SNAPSHOT,
  LANDING_TOKENS,
  landingCountHead,
  landingCountRest,
  type LandingStats,
} from '../../../shared/landingStats';
import { LANDING_STATS_SCRIPT_ID } from '../../../shared/landingStatsScriptId';
import { capturedLandingStats } from './embeddedLandingStats';

export function faqTitle(): string {
  return `${t('Какую работу выбрать: ответы на вопросы')} | OpenQareer`;
}

export function faqDescription(): string {
  return t(
    '{count, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответов}}: какую работу выбрать, как найти работу, составить резюме под вакансию и сопроводительное письмо, что писать в отклике на вакансию.',
    { count: faqCount() },
  );
}
const SIGNUP = '/signup?from=faq';
const PHONE_QUERY = '(max-width: 760px)';

function ArrowLink({
  href,
  className,
  children,
}: Readonly<{ href: string; className: string; children: React.ReactNode }>) {
  const own = pageHref(href);
  if (!own) return null;
  return (
    <a className={className} href={own}>
      {children}
      <ArrowRight size={16} className="pg-icon" aria-hidden="true" />
    </a>
  );
}

function Entry({
  entry,
  choice,
  open,
  onToggle,
  hidden,
  isFirst,
}: Readonly<{
  entry: FaqEntry;
  choice: boolean | undefined;
  open: boolean;
  onToggle: () => void;
  hidden: boolean;
  isFirst: boolean;
}>) {
  return (
    <article
      className={`pg-qa${choice === true ? ' is-open' : ''}${choice === false ? ' is-closed' : ''}${isFirst ? ' is-first' : ''}`}
      id={entry.id}
      hidden={hidden}
    >
      <h3>
        <button type="button" className="pg-qbtn" aria-expanded={open} onClick={onToggle}>
          {entry.question}
        </button>
      </h3>
      <p>{entry.answer}</p>
      {entry.go ? (
        <ArrowLink className="pg-link pg-go" href={entry.go.href}>
          {entry.go.text}
        </ArrowLink>
      ) : null}
    </article>
  );
}

function Topic({
  topic,
  isOpen,
  choiceOf,
  toggle,
  query,
  children,
}: Readonly<{
  children?: React.ReactNode;
  topic: FaqTopic;
  isOpen: (id: string, first: boolean) => boolean;
  choiceOf: (id: string) => boolean | undefined;
  toggle: (id: string, first: boolean) => void;
  query: string;
}>) {
  return (
    <section className="pg-topic" id={topic.id} aria-labelledby={`h-${topic.id}`}>
      <header>
        <h2 id={`h-${topic.id}`}>{topic.title}</h2>
        {topic.link ? (
          <ArrowLink className="pg-link" href={topic.link.href}>
            {topic.link.text}
          </ArrowLink>
        ) : null}
      </header>
      {topic.items.map((entry, index) => (
        <Entry
          key={entry.id}
          entry={entry}
          isFirst={index === 0}
          choice={choiceOf(entry.id)}
          open={isOpen(entry.id, index === 0)}
          onToggle={() => toggle(entry.id, index === 0)}
          hidden={
            query !== '' && !`${entry.question} ${entry.answer}`.toLowerCase().includes(query)
          }
        />
      ))}
      {children}
    </section>
  );
}

/** First answer of a topic is open on desktop; a phone starts folded. */
function useOpenState() {
  const [desktop, setDesktop] = React.useState(true);
  const [chosen, setChosen] = React.useState<Readonly<Record<string, boolean>>>({});
  React.useEffect(() => {
    setDesktop(!window.matchMedia(PHONE_QUERY).matches);
    const id = window.location.hash.slice(1);
    if (id) setChosen((state) => ({ ...state, [id]: true }));
  }, []);
  const isOpen = (id: string, first: boolean) => chosen[id] ?? (first && desktop);
  const toggle = (id: string, first: boolean) =>
    setChosen((state) => ({ ...state, [id]: !(state[id] ?? (first && desktop)) }));
  const choiceOf = (id: string) => chosen[id];
  return { isOpen, choiceOf, toggle };
}

/** The topic the reader is in, for the contents list. */
function useCurrentTopic(): string {
  const [current, setCurrent] = React.useState(() => faqTopics()[0]?.id ?? '');
  React.useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) setCurrent(entry.target.id);
        });
      },
      { rootMargin: '-30% 0px -60% 0px' },
    );
    document.querySelectorAll('.pg-topic').forEach((node) => observer.observe(node));
    return () => observer.disconnect();
  }, []);
  return current;
}

function Contents({ current }: Readonly<{ current: string }>) {
  return (
    <nav className="pg-toc" aria-label={t('Темы')}>
      {faqTopics().map((topic) => (
        <a key={topic.id} href={`#${topic.id}`} aria-current={topic.id === current}>
          {topic.title} <span>{topic.items.length}</span>
        </a>
      ))}
      <div className="pg-toc-side">
        <b>{t('Не нашли свой вопрос?')}</b>
        <p>
          {t(
            'Загрузите резюме — OpenQareer покажет, что мешает именно вам: резюме, отклик или ожидания по зарплате.',
          )}
        </p>
        <a className="pg-btn is-primary" href={pageHref(SIGNUP) ?? SIGNUP}>
          {t('Загрузить резюме')}
        </a>
      </div>
    </nav>
  );
}

/** Pool numbers: tokens in the prerendered file, the server's reading in the browser. */
function LiveCount({ stats }: Readonly<{ stats: LandingStats }>) {
  const tokens = stats.activeCount < 0;
  const active = tokens ? LANDING_TOKENS.active : landingCountHead(stats);
  const rest = tokens ? LANDING_TOKENS.countRest : landingCountRest(stats);
  const json = tokens ? LANDING_TOKENS.json : JSON.stringify(stats).replace(/</gu, '\\u003c');
  return (
    <>
      <p className="pg-live">
        <b>{active}</b>
        {rest}
      </p>
      <script
        type="application/json"
        id={LANDING_STATS_SCRIPT_ID}
        dangerouslySetInnerHTML={{ __html: json }}
      />
    </>
  );
}

function FaqHero({
  query,
  onQuery,
  stats,
}: Readonly<{ query: string; onQuery: (value: string) => void; stats: LandingStats }>) {
  return (
    <section className="pg-hero">
      <div className="ps-wrap">
        <span className="pg-eyebrow">
          {t(
            'Ответы на {count, plural, one {# главный вопрос} few {# главных вопроса} many {# главных вопросов} other {# главных вопросов}} о поиске работы',
            { count: faqCount() },
          )}
        </span>
        <h1>{t('Какую работу выбрать и как её найти')}</h1>
        <p className="pg-lead">
          {t(
            'Кем можно работать с вашим опытом, как найти работу, почему нет ответа на отклики, что говорить на собеседовании и как не продешевить с оффером.',
          )}
        </p>
        <form className="pg-search" role="search" onSubmit={(event) => event.preventDefault()}>
          <MagnifyingGlass size={18} aria-hidden="true" />
          <label className="pg-sr" htmlFor="fq-s">
            {t('Найти вопрос')}
          </label>
          <input
            id="fq-s"
            placeholder={t('Например: что писать в отклике')}
            value={query}
            onChange={(event) => onQuery(event.target.value)}
          />
        </form>
        <LiveCount stats={stats} />
      </div>
    </section>
  );
}

function FaqCta({ onNavigate }: Readonly<{ onNavigate: DocPageProps['onNavigate'] }>) {
  return (
    <div className="pg-strip pg-cta-mid">
      <div>
        <h3>{t('Узнайте, что мешает именно вам')}</h3>
        <p>
          {t('Загрузите резюме: покажем должности, на которые вы проходите, и вакансии под них.')}
        </p>
      </div>
      <PageLink to={SIGNUP} className="pg-btn is-primary is-lg" onNavigate={onNavigate}>
        {t('Загрузить резюме')}
      </PageLink>
    </div>
  );
}

export function FaqPage({
  onNavigate,
  signedIn,
  isAdmin,
  stats,
}: DocPageProps & { readonly stats?: LandingStats }) {
  const live = stats ?? capturedLandingStats() ?? LANDING_STATS_SNAPSHOT;
  const [query, setQuery] = React.useState('');
  const { isOpen, choiceOf, toggle } = useOpenState();
  const current = useCurrentTopic();
  const needle = query.trim().toLowerCase();
  const topics = faqTopics();
  return (
    <PublicDocShell
      onNavigate={onNavigate}
      signedIn={signedIn}
      isAdmin={isAdmin}
      title={faqTitle()}
      current="faq"
      structuredData={faqStructuredData()}
      structuredDataTranslated
    >
      <DocCrumbs current={t('Вопросы и ответы')} onNavigate={onNavigate} />
      <FaqHero query={query} onQuery={setQuery} stats={live} />
      <div className="ps-wrap pg-fq">
        <Contents current={current} />
        <div>
          {topics.map((topic, index) => (
            <Topic
              key={topic.id}
              topic={topic}
              isOpen={isOpen}
              choiceOf={choiceOf}
              toggle={toggle}
              query={needle}
            >
              {index === topics.length - 1 ? <FaqCta onNavigate={onNavigate} /> : null}
            </Topic>
          ))}
        </div>
      </div>
    </PublicDocShell>
  );
}
