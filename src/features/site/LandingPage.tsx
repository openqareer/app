import React from 'react';
import { AppleLogo, ArrowRight, WindowsLogo } from '@phosphor-icons/react';
import type { AuthUser } from '../coach/coachApi';
import {
  LANDING_STATS_SCRIPT_ID,
  LANDING_STATS_SNAPSHOT,
  LANDING_TOKENS,
  landingCountHead,
  landingCountWord,
  formatPoolDate,
  landingFeed,
  landingFeedHead,
  type LandingFeedHead,
  type LandingFeedRow,
  type LandingStats,
} from '../../../shared/landingStats';
import { t } from '../../../shared/i18n/t';
import { pageSiteCode } from '../../../shared/publicSiteChrome';
import { rich } from '../i18n/rich';
import { pageHref } from './pageHref';
import {
  AppVersionNote,
  DESKTOP_DOWNLOAD_PATH,
  WINDOWS_DOWNLOAD_PATH,
  useDesktopRelease,
} from './DesktopDownload';
import { SiteLink } from './SiteLink';
import { capturedLandingStats } from './embeddedLandingStats';
import { preloadAuthPages } from './authPagesLoader';
import { FaqAnswer, PublicFooter, PublicHeader } from './PublicSiteChrome';
import { LandingFeed } from './LandingFeed';
import { LandingTiers } from './LandingTiers';
import { LandingVacancies } from './LandingVacancies';
import {
  homeFaq,
  homeTools,
  howSteps,
  type HomeFaqLink,
  type HomeTool,
} from './landingHomeContent';
import { TOOL_ICONS } from './homeToolIcons';
import { landingStructuredData } from './publicSiteStructuredData';
import { landingTitle } from './siteTitles';

interface LandingPageProps {
  readonly session?: AuthUser | null;
  readonly onNavigate: (path: string) => void;
  readonly onSessionChange?: (session: AuthUser | null) => void;
  /**
   * Pool numbers and the vacancy feed. The prerenderer passes tokens the
   * server replaces; in the browser the page reads the snapshot the server
   * embedded, so hydration shows the same text.
   */
  readonly stats?: LandingStats;
}

export const LANDING_HERO_TITLE = 'Выберите вакансию. Отклик уйдёт в одно нажатие';

/** Snapshot embedded by the server; the last approved reading otherwise. */
export function readEmbeddedLandingStats(): LandingStats {
  if (typeof document === 'undefined') return LANDING_STATS_SNAPSHOT;
  const captured = capturedLandingStats();
  if (captured) return captured;
  const node = document.getElementById(LANDING_STATS_SCRIPT_ID);
  try {
    const parsed = node?.textContent ? (JSON.parse(node.textContent) as LandingStats) : null;
    return parsed && Array.isArray(parsed.vacancies) ? parsed : LANDING_STATS_SNAPSHOT;
  } catch {
    return LANDING_STATS_SNAPSHOT;
  }
}

const TOKEN_HEAD: LandingFeedHead = {
  fresh: LANDING_TOKENS.fresh,
  freshWord: LANDING_TOKENS.freshWord,
  sources: LANDING_TOKENS.reachSources,
  sourcesWord: LANDING_TOKENS.reachSourcesWord,
};

function counts(stats: LandingStats) {
  const tokens = stats.activeCount < 0;
  return {
    active: tokens ? LANDING_TOKENS.active : landingCountHead(stats),
    word: tokens ? LANDING_TOKENS.activeWord : landingCountWord(stats),
    head: tokens ? TOKEN_HEAD : landingFeedHead(stats),
    date: tokens ? LANDING_TOKENS.date : formatPoolDate(stats.updatedAt),
    json: tokens ? LANDING_TOKENS.json : JSON.stringify(stats).replace(/</gu, '\\u003c'),
  };
}

type Navigate = (path: string) => void;

function Cta({
  to,
  className,
  onNavigate,
  children,
}: {
  readonly to: string;
  readonly className: string;
  readonly onNavigate: Navigate;
  readonly children: React.ReactNode;
}) {
  // На другом языке вход и кабинет берут свой язык при открытии страницы: обычная ссылка.
  if (pageSiteCode() !== 'ru') {
    return (
      <a href={pageHref(to) ?? to} className={className}>
        {children}
      </a>
    );
  }
  return (
    <SiteLink to={to} className={className} onNavigate={onNavigate} onWarm={preloadAuthPages}>
      {children}
    </SiteLink>
  );
}

/**
 * B577: both variants are in the markup and CSS shows one by the
 * `data-oq-signed-in` mark on <html>, so the session answer never redraws it.
 */
function SessionCta({
  onNavigate,
  label,
  size = 'btn primary lg',
}: {
  readonly onNavigate: Navigate;
  readonly label: string;
  readonly size?: string;
}) {
  return (
    <>
      <Cta to="/signup?from=home" className={`${size} ps-guest`} onNavigate={onNavigate}>
        {label}
      </Cta>
      <Cta to="/app" className={`${size} ps-member`} onNavigate={onNavigate}>
        {t('Открыть кабинет')}
      </Cta>
    </>
  );
}

/** Ссылка есть, только когда на языке страницы есть куда вести. */
function OptionalLink({ href, text }: { readonly href: string; readonly text: string }) {
  const own = pageHref(href);
  return own ? <a href={own}>{text}</a> : <>{text}</>;
}

function Count({ active, word }: { readonly active: string; readonly word: string }) {
  return (
    <p className="count">
      {active ? <b>{active}</b> : null}
      {active ? ' ' : ''}
      {word}
    </p>
  );
}

interface HeroProps {
  readonly stats: LandingStats;
  readonly onNavigate: Navigate;
  readonly onSessionChange?: (session: AuthUser | null) => void;
}

interface OpenMatch {
  readonly job: LandingFeedRow;
  readonly opener: HTMLElement;
}

const MatchDialog = React.lazy(() => import('./MatchDialog'));

/** Каталог на другом языке — серверная страница; пока его нет, вошедшего ждёт кабинет. */
function openJob(href: string, onNavigate: Navigate) {
  if (pageSiteCode() === 'ru') onNavigate(href);
  else window.location.assign(pageHref('/vacancies') ? href : '/app');
}

/** The feed and the sign-in window it opens (B887). */
function HeroFeed({
  pool,
  head,
  onNavigate,
  onSessionChange,
}: {
  readonly pool: readonly LandingFeedRow[];
  readonly head: LandingFeedHead;
  readonly onNavigate: Navigate;
  readonly onSessionChange?: (session: AuthUser | null) => void;
}) {
  const [match, setMatch] = React.useState<OpenMatch | null>(null);
  const closeMatch = React.useCallback(() => setMatch(null), []);
  const openMatch = (job: LandingFeedRow, opener: HTMLElement) => {
    // A signed-in visitor needs no window: straight to the vacancy.
    if (document.documentElement.hasAttribute('data-oq-signed-in')) {
      openJob(job.href, onNavigate);
      return;
    }
    preloadAuthPages();
    setMatch({ job, opener });
  };
  return (
    <>
      <LandingFeed pool={pool} head={head} frozen={match !== null} onMatch={openMatch} />
      {match ? (
        <React.Suspense fallback={null}>
          <MatchDialog
            job={match.job}
            opener={match.opener}
            onClose={closeMatch}
            onNavigate={onNavigate}
            onSessionChange={onSessionChange}
          />
        </React.Suspense>
      ) : null}
    </>
  );
}

function Hero({ stats, onNavigate, onSessionChange }: HeroProps) {
  const c = counts(stats);
  return (
    <section className="scr hero" aria-labelledby="hero-heading">
      <div className="wrap">
        <div>
          <span className="label">{t('Не ищите работу. Выбирайте')}</span>
          <h1 id="hero-heading">
            {t('Выберите вакансию.')} <br />
            <span>{t('Отклик уйдёт в\u00a0одно\u00a0нажатие')}</span>
          </h1>
          <p className="lead">
            {rich(
              t(
                'Загрузите резюме: ИИ покажет, кем вам работать и сколько там платят, найдёт <a>свежие вакансии</a> с процентом совпадения, сделает резюме, письмо и ответы на анкету. Вы нажимаете один раз, и приложение для Mac или Windows отправляет отклик.',
              ),
              { a: (text) => <OptionalLink href="/vacancies" text={text} /> },
            )}
          </p>
          <div className="cta">
            <SessionCta onNavigate={onNavigate} label={t('Загрузить резюме бесплатно')} />
          </div>
          <Count active={c.active} word={c.word} />
        </div>
        <HeroFeed
          pool={landingFeed(stats)}
          head={c.head}
          onNavigate={onNavigate}
          onSessionChange={onSessionChange}
        />
      </div>
      <script
        type="application/json"
        id={LANDING_STATS_SCRIPT_ID}
        dangerouslySetInnerHTML={{ __html: c.json }}
      />
    </section>
  );
}

function How({ onNavigate }: { onNavigate: Navigate }) {
  return (
    <section className="scr" id="how" aria-labelledby="how-heading">
      <div className="wrap">
        <div className="sh one">
          <div>
            <span className="label">{t('Как это работает')}</span>
            <h2 id="how-heading">{t('Пять шагов от резюме до оффера')}</h2>
            <p className="lead hide-m">
              {t(
                'Вы выбираете вакансии, ИИ готовит резюме, письма и ответы на анкеты. Отклик уходит из приложения в одно нажатие.',
              )}
            </p>
          </div>
        </div>
        <ol className="how">
          {howSteps().map(([title, text], index) => (
            <li key={title}>
              <span className="n">{String(index + 1).padStart(2, '0')}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
        <div className="after">
          <SessionCta onNavigate={onNavigate} label={t('Загрузить резюме')} />
          <a className="link" href="#tariffs">
            {t('Сравнить тарифы')} <ArrowRight className="ic" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}

const MIN_TOOL_CARDS = 3;

/** Что на этом языке открыто без регистрации помимо инструментов: добирает ряд до трёх карточек. */
function readingCards(): readonly HomeTool[] {
  return [
    {
      href: '/blog',
      icon: 'doc',
      title: t('Статьи о поиске работы'),
      text: t('Как составить резюме и почему отклики остаются без ответа.'),
    },
    {
      href: '/faq',
      icon: 'chat',
      title: t('Вопросы и ответы'),
      text: t('Как устроены подбор вакансий, отклики и тарифы.'),
    },
    {
      href: '/tariffs',
      icon: 'list',
      title: t('Сравнение тарифов'),
      text: t('Что входит в бесплатный и платные тарифы.'),
    },
  ];
}

/**
 * B874: инструменты, которые есть на языке страницы. Переведённый инструмент появляется сам;
 * пока их меньше трёх, ряд дополняют статьи, вопросы и тарифы, чтобы не стояла одна карточка.
 */
function shownTools(): readonly HomeTool[] {
  const own = (tools: readonly HomeTool[]) =>
    tools.flatMap((tool) => {
      const href = pageHref(tool.href);
      return href ? [{ ...tool, href }] : [];
    });
  const tools = own(homeTools());
  if (tools.length >= MIN_TOOL_CARDS) return tools;
  return [...tools, ...own(readingCards()).slice(0, MIN_TOOL_CARDS - tools.length)];
}

function Tools() {
  return (
    <section className="scr" id="tools" aria-labelledby="tools-heading">
      <div className="wrap">
        <div className="sh">
          <div>
            <span className="label">{t('Инструменты')}</span>
            <h2 id="tools-heading">{t('Попробуйте без регистрации')}</h2>
          </div>
        </div>
        <div className="tools">
          {shownTools().map((tool) => {
            const Icon = TOOL_ICONS[tool.icon];
            return (
              <a className="tool" href={tool.href} key={tool.href}>
                <span className="ib">
                  <Icon size={22} aria-hidden="true" />
                </span>
                <h3>
                  {tool.title}
                  <ArrowRight className="ic" aria-hidden="true" />
                </h3>
                <p>{tool.text}</p>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Tariffs() {
  return (
    <section className="scr" id="tariffs" aria-labelledby="tariffs-heading">
      <div className="wrap">
        <div className="sh">
          <div>
            <span className="label">{t({ id: 'site.pricing', message: 'Тарифы' })}</span>
            <h2 id="tariffs-heading">{t('Сколько работы отдать нам')}</h2>
          </div>
          <p>
            <a className="link" href={pageHref('/tariffs') ?? '/tariffs'}>
              {t('Сравнить тарифы подробно')} <ArrowRight className="ic" aria-hidden="true" />
            </a>
          </p>
        </div>
        <LandingTiers />
      </div>
    </section>
  );
}

function faqLinks(links: readonly HomeFaqLink[] | undefined) {
  return links?.flatMap((link) => {
    const href = pageHref(link.href);
    return href ? [{ ...link, href }] : [];
  });
}

function Faq() {
  return (
    <section className="scr" id="faq" aria-labelledby="faq-heading">
      <div className="wrap">
        <div className="sh">
          <div>
            <span className="label">{t({ id: 'site.faq', message: 'Вопросы' })}</span>
            <h2 id="faq-heading">{t('Ответы на вопросы')}</h2>
          </div>
          <p>
            <a className="link" href={pageHref('/faq') ?? '/faq'}>
              {t('Все вопросы и ответы')} <ArrowRight className="ic" aria-hidden="true" />
            </a>
          </p>
        </div>
        <div className="faq">
          {homeFaq().map((column, columnIndex) => (
            <div key={columnIndex}>
              {column.map((item) => (
                <details className="q" key={item.question}>
                  <summary>{item.question}</summary>
                  <div className="a">
                    <FaqAnswer text={item.answer} links={faqLinks(item.links)} />
                  </div>
                </details>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function AppBadges() {
  return (
    <>
      <a className="macbadge" href={DESKTOP_DOWNLOAD_PATH} download>
        <AppleLogo className="apl" weight="fill" aria-hidden="true" />
        <span>
          <small>{t('Скачать для')}</small>macOS
        </span>
      </a>
      <a className="macbadge" href={WINDOWS_DOWNLOAD_PATH} download>
        <WindowsLogo className="apl" weight="fill" aria-hidden="true" />
        <span>
          <small>{t('Скачать для')}</small>Windows
        </span>
      </a>
    </>
  );
}

function End({ onNavigate, appVersion }: { onNavigate: Navigate; appVersion: string | null }) {
  return (
    <section className="scr end" aria-labelledby="end-heading">
      <div className="wrap">
        <div>
          <h2 id="end-heading">{t('Какую работу выбрать? Начните с резюме')}</h2>
          <p>
            {t('Загрузите резюме и посмотрите, на какие должности вы проходите прямо сейчас.')}{' '}
            <a href={pageHref('/faq') ?? '/faq'}>{t('Какую работу выбрать и как её найти')}</a>
          </p>
          <div className="cta">
            <SessionCta onNavigate={onNavigate} label={t('Начать бесплатно')} />
          </div>
          <div className="getapp" id="download">
            <AppBadges />
            <p>
              {t('В приложении: отклик в одно нажатие, подключение LinkedIn, посты и комментарии')}
            </p>
            <AppVersionNote version={appVersion} />
          </div>
        </div>
      </div>
    </section>
  );
}

export function LandingPage({ session, onNavigate, onSessionChange, stats }: LandingPageProps) {
  const [current] = React.useState<LandingStats>(() => stats ?? readEmbeddedLandingStats());
  const signedIn = Boolean(session);
  const appVersion = useDesktopRelease();
  React.useEffect(() => {
    document.title = landingTitle();
  }, []);

  return (
    <div className="ps">
      <a className="ps-skip" href="#main">
        {t('К содержимому')}
      </a>
      {/* Разметка для поисковика описывает русскую страницу; у других языков её не было. */}
      {pageSiteCode() === 'ru' ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(landingStructuredData()).replace(/</gu, '\\u003c'),
          }}
        />
      ) : null}
      <PublicHeader
        onNavigate={onNavigate}
        onLanding
        signedIn={signedIn}
        isAdmin={session?.role === 'admin'}
      />
      <main id="main" className="hm">
        <Hero stats={current} onNavigate={onNavigate} onSessionChange={onSessionChange} />
        <How onNavigate={onNavigate} />
        <LandingVacancies
          onNavigate={onNavigate}
          signupLabel={
            <SessionCta onNavigate={onNavigate} label={t('Загрузить резюме')} size="btn primary" />
          }
        />
        <Tools />
        <Tariffs />
        <Faq />
        <End onNavigate={onNavigate} appVersion={appVersion} />
      </main>
      <PublicFooter onNavigate={onNavigate} onLanding signedIn={signedIn} />
    </div>
  );
}
