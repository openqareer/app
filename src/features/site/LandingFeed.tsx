import React from 'react';
import { ArrowRight } from '@phosphor-icons/react';
import { t } from '../../../shared/i18n/t';
import { pageHref } from './pageHref';
import {
  LANDING_TOKENS,
  shortSalary,
  type LandingFeedHead,
  type LandingFeedRow,
} from '../../../shared/landingStats';

export const FEED_TICK_MS = 4500;
export const FEED_SHOWN = 5;

interface ShownRow {
  readonly id: number;
  readonly row: LandingFeedRow;
  readonly fresh: boolean;
}

function initialRows(pool: readonly LandingFeedRow[]): ShownRow[] {
  return pool.slice(0, FEED_SHOWN).map((row, id) => ({ id, row, fresh: false }));
}

/** WCAG 2.2.2: the ticker pauses on hover and focus and has its own button. */
function useFeed(pool: readonly LandingFeedRow[], frozen: boolean) {
  const [rows, setRows] = React.useState<readonly ShownRow[]>(() => initialRows(pool));
  const [paused, setPaused] = React.useState(false);
  const [held, setHeld] = React.useState(false);
  const [reduced, setReduced] = React.useState(false);
  const next = React.useRef(FEED_SHOWN);

  React.useEffect(() => {
    setReduced(window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }, []);

  React.useEffect(() => {
    if (paused || held || frozen || reduced || pool.length === 0) return undefined;
    const timer = window.setInterval(() => {
      const index = next.current;
      next.current += 1;
      const row = pool[index % pool.length];
      if (!row) return;
      setRows((current) => [{ id: index, row, fresh: true }, ...current].slice(0, FEED_SHOWN));
    }, FEED_TICK_MS);
    return () => window.clearInterval(timer);
  }, [paused, held, frozen, reduced, pool]);

  return { rows, paused, reduced, setPaused, setHeld };
}

const TOKEN_MARK = '%%';

/** B887: «Узнать совпадение» открывает окно входа; процент гостю не показывается. */
function MatchIcon() {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="2.4" opacity=".28" />
      <path d="M10 2a8 8 0 0 1 8 8" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function rowSalary(row: LandingFeedRow, id: number) {
  // B874: на других языках сумму уже записал сервер, в правилах языка.
  if (row.short) return row.short;
  // Prerendered file: the server fills these tokens in; the ticker's later rows are real.
  if (row.salary.startsWith(TOKEN_MARK)) {
    return { amount: LANDING_TOKENS.feedAmount(id), period: LANDING_TOKENS.feedPeriod(id) };
  }
  return shortSalary(row.salary);
}

function FeedList({
  rows,
  setHeld,
  onMatch,
}: {
  readonly rows: readonly ShownRow[];
  readonly setHeld: (held: boolean) => void;
  readonly onMatch: (row: LandingFeedRow, opener: HTMLElement) => void;
}) {
  return (
    <ul
      className="rows k"
      aria-label={t('Новые вакансии из открытого каталога')}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      {rows.map(({ id, row, fresh }) => {
        const salary = rowSalary(row, id);
        return (
          <li key={id} className={fresh ? 'new' : undefined}>
            <a className="v" href={row.href}>
              <span className="t">{row.title}</span>
              <span className="m">{row.meta}</span>
            </a>
            <button
              type="button"
              className="fit"
              onClick={(event) => onMatch(row, event.currentTarget)}
            >
              <MatchIcon />
              {t('Узнать совпадение')}
            </button>
            <span className="s">
              {salary.amount}
              {salary.period ? <small>{salary.period}</small> : null}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** B887: the feed head says what is new today and how many sources feed the catalog. */
function FeedHead({
  head,
  reduced,
  paused,
  setPaused,
}: {
  readonly head: LandingFeedHead;
  readonly reduced: boolean;
  readonly paused: boolean;
  readonly setPaused: (paused: boolean) => void;
}) {
  return (
    <div className="card-h k">
      <b>
        <i aria-hidden="true" />
        <span>
          <strong>{head.fresh}</strong> {head.freshWord}
        </span>
      </b>
      <span className="n">
        <strong>{head.sources}</strong> {head.sourcesWord}
      </span>
      {reduced ? null : (
        <button
          className="pause sp"
          type="button"
          aria-pressed={paused}
          onClick={() => setPaused(!paused)}
        >
          {paused
            ? t({ id: 'site.feed.resume', message: 'Дальше' })
            : t({ id: 'site.feed.pause', message: 'Пауза' })}
        </button>
      )}
    </div>
  );
}

export function LandingFeed({
  pool,
  head,
  frozen,
  onMatch,
}: {
  readonly pool: readonly LandingFeedRow[];
  readonly head: LandingFeedHead;
  /** The sign-in window is open: the rows stop moving under it. */
  readonly frozen: boolean;
  /** The row the guest wants a match for, and the button to return focus to. */
  readonly onMatch: (row: LandingFeedRow, opener: HTMLElement) => void;
}) {
  const { rows, paused, reduced, setPaused, setHeld } = useFeed(pool, frozen);
  const catalog = pageHref('/vacancies');
  // Строк на языке страницы ещё нет: пустую карточку с шапкой не показываем.
  if (pool.length === 0) return null;
  return (
    <div className="feed">
      <div className="card raised">
        <FeedHead head={head} reduced={reduced} paused={paused} setPaused={setPaused} />
        <FeedList rows={rows} setHeld={setHeld} onMatch={onMatch} />
        <div className="card-f">
          <a className="link" href={pageHref('/signup?from=home&alert=1') ?? '/signup'}>
            {t('Присылать новые по моей профессии')}
          </a>
          {catalog ? (
            <a className="link" href={catalog}>
              {t('Все вакансии')} <ArrowRight className="ic" aria-hidden="true" />
            </a>
          ) : null}
        </div>
      </div>
    </div>
  );
}
