import { sharedMissedStore, type MissedStore } from './freehire/missedStore';
import { mcfPartsEnabled, MYCAREERSFUTURE_SOURCE_ID } from './freehire/myCareersFutureFeed';
import { adpRemovalsHeld } from './adpMyJobsRemovals';
import { probeVacancyLinks, type LinkProbe } from './linkLivenessProbe';
import { closesByPageOnly, pageRemovalEnabled, strictClosureProbe } from './pageConfirmedRemoval';
import { memoryGoneStore, type GoneStore } from './platforms/goneStore';
import {
  createMyCareersFutureCardProbe,
  isMyCareersFuturePage,
} from './platforms/myCareersFutureCard';
import { isCareerSite } from './careerSites';
import { logRemovalTally } from './removalTally';
import { createTrudvsemCardProbe, isTrudvsemPage } from './platforms/trudvsemCard';
import { confirmsLiveness, WALK_HELD_SOURCE_IDS } from './poolLiveness';
import { TRUST_EVERY_PAGE, type PageEvidence } from './pageGoneTrust';
import type { VacancyLink, VacancyPoolStore } from './vacancyPoolStore';

/**
 * B642 — вакансия работодателя, которой не было в последнем полном чтении
 * (источник упал или прочитан частично), проверяется по ссылке: 404/410 или
 * переход на список — снята сразу, открылась — считается виденной. Правило
 * «не видели 7 дней» остаётся запасным для ссылок, которые проверить нельзя.
 */

/** Запись, невиденная дольше суток, идёт в проверку (доски читаются раз в 3 ч). */
export const UNSEEN_PROBE_AFTER_MS = 24 * 60 * 60 * 1000;
/** Одна и та же ссылка с ответом «неизвестно» спрашивается не чаще раза в 6 ч. */
export const UNSEEN_REPROBE_MS = 6 * 60 * 60 * 1000;
/** B911: открытая страница пропавшей из списка спрашивается снова не раньше чем через столько. */
export const PAGE_OPEN_REPROBE_MS = 3 * 24 * 60 * 60 * 1000;
/**
 * B985: столько раз подряд страница может не ответить (не раньше чем через 6 ч каждый раз, то есть
 * больше суток). Дальше спрашиваем редко: вакансия остаётся открытой, а ссылка — в списке на разбор.
 */
export const UNSEEN_MAX_UNANSWERED = 5;
/** Промолчавшую столько раз спрашиваем не чаще: вдруг площадка начала отвечать 404. */
export const UNSEEN_SILENT_RETRY_MS = 7 * 24 * 60 * 60 * 1000;
/** Ссылок за такт. */
export const UNSEEN_PROBE_LIMIT = 100;
/** Ссылок одного источника за такт: чужой сервер не нагружается, молчащий не занимает весь такт. */
export const UNSEEN_PER_SOURCE = 2;
/** Источников за такт не больше: у каждого — одно короткое чтение по индексу. */
export const UNSEEN_SOURCES_PER_TICK = 2_000;
/** Из стольких невиденных записей источника выбираются ссылки такта. */
const UNSEEN_SOURCE_ROWS = 50;
const UNSEEN_CONCURRENCY = 4;

/** Память обхода: когда спрашивали ссылку и с какого источника продолжать. */
export class UnseenLinkWalk {
  readonly askedAt = new Map<string, number>();
  /** Начало случайное: после перезапуска обход не проходит одно и то же начало списка. */
  constructor(
    public position = Math.floor(Math.random() * Number.MAX_SAFE_INTEGER),
    readonly random: () => number = Math.random,
    /** Первые «нет» карточек площадок: снимает только второй такой ответ подряд. */
    readonly goneOnce: GoneStore = memoryGoneStore(),
    /** Не найденные полными чтениями крупной ленты: только их карточки и спрашиваются. */
    readonly missed: MissedStore = sharedMissedStore,
    /**
     * B985: сколько раз страница не ответила, а после последнего из них — время молчания; файл,
     * чтобы пережить перезапуск.
     */
    readonly unanswered: GoneStore = memoryGoneStore(),
  ) {}

  /** Когда источник последний раз ответил открытой карточкой. */
  readonly openedAt = new Map<string, number>();
}

/** `noted` меньше предела — счёт молчаний, иначе время последнего из них (всегда больше предела). */
const mayAskSilent = (noted: number, nowMs: number): boolean =>
  noted < UNSEEN_MAX_UNANSWERED || nowMs - noted >= UNSEEN_SILENT_RETRY_MS;

/** Несколько ссылок источника, каждый раз другие: первые без ответа не закрывают остальные. */
function pickFromSource(
  links: readonly VacancyLink[],
  walk: UnseenLinkWalk,
  nowMs: number,
  count: number = UNSEEN_PER_SOURCE,
): readonly VacancyLink[] {
  const due = links.filter(
    (link) =>
      nowMs - (walk.askedAt.get(link.id) ?? 0) >= UNSEEN_REPROBE_MS &&
      mayAskSilent(walk.unanswered.get(link.id) ?? 0, nowMs),
  );
  if (due.length <= count) return due;
  const start = Math.floor(walk.random() * due.length);
  return Array.from({ length: count }, (_, step) => due[(start + step) % due.length]!);
}

interface DueLinks {
  readonly links: readonly VacancyLink[];
  /** Чья ссылка: пачка идёт по многим источникам, а подтверждение живости — своё у каждого. */
  readonly sourceOf: ReadonlyMap<string, string>;
}

/**
 * Ссылки такта — по кругу источников. Раньше каждый такт читал одни и те же самые давние записи
 * пула: площадка без ответа («неизвестно») держала очередь, до остальных она не доходила.
 */
function nextDue(
  pool: VacancyPoolStore,
  sourceIds: readonly string[],
  walk: UnseenLinkWalk,
  nowMs: number,
): DueLinks {
  const due: VacancyLink[] = [];
  const sourceOf = new Map<string, string>();
  const take = (sourceId: string, rows: number, count: number): void => {
    const links = pool.loadUnseenLinks?.([sourceId], nowMs - UNSEEN_PROBE_AFTER_MS, rows) ?? [];
    const picked = pickFromSource(links, walk, nowMs, count);
    picked.forEach((link) => sourceOf.set(link.id, sourceId));
    due.push(...picked);
  };
  sourceIds
    .filter((id) => PLATFORM_SOURCES.has(id))
    .forEach((id) => take(id, UNSEEN_PLATFORM_ROWS, PLATFORM_QUOTA[id] ?? UNSEEN_PER_PLATFORM));
  if (mcfPartsEnabled() && sourceIds.includes(MYCAREERSFUTURE_SOURCE_ID)) {
    const picked = pickFromSource(walk.missed.due(), walk, nowMs, MISSED_PER_TICK);
    picked.forEach((link) => sourceOf.set(link.id, MYCAREERSFUTURE_SOURCE_ID));
    due.push(...picked);
  }
  const platformLinks = due.length;
  const turns = Math.min(sourceIds.length, UNSEEN_SOURCES_PER_TICK);
  for (let turn = 0; turn < turns && due.length - platformLinks < UNSEEN_PROBE_LIMIT; turn += 1) {
    const sourceId = sourceIds[walk.position % sourceIds.length]!;
    walk.position = (walk.position + 1) % sourceIds.length;
    if (!PLATFORM_SOURCES.has(sourceId) && sourceId !== MYCAREERSFUTURE_SOURCE_ID)
      take(sourceId, UNSEEN_SOURCE_ROWS, UNSEEN_PER_SOURCE);
  }
  return { links: due.slice(0, platformLinks + UNSEEN_PROBE_LIMIT), sourceOf };
}

export interface UnseenLinkReport {
  readonly checked: number;
  readonly gone: number;
  readonly open: number;
  readonly unknown: number;
}

export interface UnseenLinkResult extends UnseenLinkReport {
  readonly goneLinks: readonly VacancyLink[];
}

/**
 * Площадки (B886): взятые из-за потолка карточки обход по списку не снимает, поэтому у площадки
 * свой поток проверок вне общей очереди, и один ответ «нет» ещё не снимает.
 */
const PLATFORM_SOURCES: ReadonlySet<string> = new Set([...WALK_HELD_SOURCE_IDS, 'src-trudvsem']);
/**
 * Карточка открытого API: при сбое пустой ответ не должен снимать, поэтому «нет» принимается,
 * только пока та же площадка недавно ответила хотя бы одной открытой.
 */
const API_CARD_SOURCES: ReadonlySet<string> = new Set(['src-trudvsem']);
const API_ALIVE_MS = 8 * 60 * 60 * 1000;
/**
 * Карточек площадки за такт 15 мин: 2 400 в сутки. JobTech снимает около 2 760 вакансий в
 * сутки и каждую надо спросить дважды — ему 9 600.
 */
export const UNSEEN_PER_PLATFORM = 25;
// «Работа России» отвечает по вакансии около минуты: 8 за такт — около 750 в сутки.
const PLATFORM_QUOTA: Readonly<Record<string, number>> = {
  'src-fh-jobtech': 100,
  'src-trudvsem': 8,
};
/**
 * MyCareersFuture теряет 4–6 тыс. вакансий в сутки, до 11 тыс. после перерыва; тактов проверки
 * около 72 в сутки — это 10 800 карточек.
 */
export const MISSED_PER_TICK = 150;
/** Окно выборки: спрошенные и отвечающие «неизвестно» не должны его занимать целиком. */
const UNSEEN_PLATFORM_ROWS = 2_000;

/** Второй «нет» считается не раньше чем через час после первого. */
export const GONE_AGAIN_AFTER_MS = 60 * 60 * 1000;

/**
 * Отказ, 429, 5xx и обрыв сюда не доходят: они не «нет» и первый ответ не отменяют
 * (404, 500, 404 с часом между 404 — снята). Открывшаяся карточка сбрасывает счёт.
 */
function confirmedGone(walk: UnseenLinkWalk, sourceId: string, id: string, nowMs: number): boolean {
  if (!PLATFORM_SOURCES.has(sourceId) && !isCareerSite(sourceId)) return true;
  const first = walk.goneOnce.get(id);
  if (first === undefined) walk.goneOnce.set(id, nowMs);
  if (first === undefined || nowMs - first < GONE_AGAIN_AFTER_MS) return false;
  walk.goneOnce.delete(id);
  return true;
}

/**
 * Чьи ссылки проверяются: включённые источники, подтверждающие живость, и площадки даже
 * выключенные — их карточки не снимает ни возраст, ни обход.
 */
export function linkCheckSourceIds(
  sources: Iterable<{ readonly id: string; readonly enabled: boolean }>,
): string[] {
  return (
    [...sources]
      .filter(
        (s) =>
          PLATFORM_SOURCES.has(s.id) ||
          (s.enabled &&
            (confirmsLiveness(s.id) || s.id === MYCAREERSFUTURE_SOURCE_ID || isCareerSite(s.id))),
      )
      // B911: сайты компаний обходит `sitePageCheck.ts`, включая источники вне реестра.
      .filter((s) => !s.id.startsWith('src-company-site-') && !adpRemovalsHeld(s.id))
      .map((s) => s.id)
  );
}

/** B985: после последнего молчания строка журнала называет ссылку для разбора. */
function noteUnanswered(
  walk: UnseenLinkWalk,
  asked: readonly VacancyLink[],
  sourceOf: ReadonlyMap<string, string>,
  answered: ReadonlySet<string>,
  nowMs: number,
): void {
  for (const { id } of asked) {
    const sourceId = sourceOf.get(id)!;
    if (answered.has(id)) walk.unanswered.delete(id);
    else if (!PLATFORM_SOURCES.has(sourceId) && sourceId !== MYCAREERSFUTURE_SOURCE_ID) {
      const tries = (walk.unanswered.get(id) ?? 0) + 1;
      walk.unanswered.set(id, tries < UNSEEN_MAX_UNANSWERED ? tries : nowMs);
      if (tries === UNSEEN_MAX_UNANSWERED) {
        console.warn(JSON.stringify({ event: 'unseen_link_unanswered', sourceId, id, tries }));
      }
    }
  }
  walk.unanswered.flush();
}

/** B985: ссылки карьерных сайтов в пачке — снятые и оставленные. */
function tallyCareerSites(
  asked: readonly VacancyLink[],
  sourceOf: ReadonlyMap<string, string>,
  goneIds: ReadonlySet<string>,
): void {
  const career = asked.filter(({ id }) => isCareerSite(sourceOf.get(id)!));
  const removed = career.filter(({ id }) => goneIds.has(id)).length;
  logRemovalTally({ path: 'career_site', removed, kept: career.length - removed });
}

const EMPTY: UnseenLinkResult = { checked: 0, gone: 0, open: 0, unknown: 0, goneLinks: [] };

/** Переход здесь не «нет», а снятие останавливает `OPENQAREER_SITE_PAGE_REMOVAL=off` (B911, B985). */
const strictPage = (sourceId: string): boolean =>
  closesByPageOnly(sourceId) || isCareerSite(sourceId);

/** Кого как спрашивать: карточку API, страницу строго или обычной пробой. */
function askByKind(
  due: readonly VacancyLink[],
  sourceOf: ReadonlyMap<string, string>,
  probe: LinkProbe,
  mcfCard: LinkProbe,
  trudvsemCard: LinkProbe,
): LinkProbe {
  const strict = strictClosureProbe(probe);
  const byPage = new Set(
    due.filter((link) => strictPage(sourceOf.get(link.id)!)).map((link) => link.url),
  );
  return (url) => {
    if (isMyCareersFuturePage(url)) return mcfCard(url);
    if (isTrudvsemPage(url)) return trudvsemCard(url);
    return byPage.has(url) ? strict(url) : probe(url);
  };
}

/** Ответившие карточки выходят из счётов «нет» и пометок «не увидели». */
function settleMarks(walk: UnseenLinkWalk, open: readonly string[], gone: readonly string[]): void {
  open.forEach((id) => walk.goneOnce.delete(id));
  walk.goneOnce.flush();
  walk.missed.settle([...open, ...gone]);
}

/** Забытые отметки не копятся: дольше срока повтора они ни на что не влияют. */
function rememberAsked(walk: UnseenLinkWalk, due: readonly VacancyLink[], nowMs: number): void {
  for (const [id, at] of walk.askedAt) if (nowMs - at >= UNSEEN_REPROBE_MS) walk.askedAt.delete(id);
  due.forEach((link) => walk.askedAt.set(link.id, nowMs));
}

/** Своё API площадки сбоит целиком: «нет» считается, только если оно недавно отдало открытую. */
const apiAlive = (walk: UnseenLinkWalk, sourceId: string, nowMs: number): boolean =>
  !API_CARD_SOURCES.has(sourceId) ||
  nowMs - (walk.openedAt.get(sourceId) ?? -Infinity) <= API_ALIVE_MS;

function mayRetire(
  walk: UnseenLinkWalk,
  evidence: PageEvidence,
  sourceId: string,
  id: string,
  nowMs: number,
): boolean {
  return (
    (pageRemovalEnabled() || !strictPage(sourceId)) &&
    evidence.mayRetire(sourceId, id, nowMs) &&
    apiAlive(walk, sourceId, nowMs) &&
    confirmedGone(walk, sourceId, id, nowMs)
  );
}

export async function checkUnseenLinks(
  pool: VacancyPoolStore,
  probe: LinkProbe,
  sourceIds: readonly string[],
  walk: UnseenLinkWalk,
  nowMs: number,
  evidence: PageEvidence = TRUST_EVERY_PAGE,
  mcfCard: LinkProbe = createMyCareersFutureCardProbe(),
  keepUnseen: (id: string) => boolean = () => false,
  trudvsemCard: LinkProbe = createTrudvsemCardProbe(),
): Promise<UnseenLinkResult> {
  if (!pool.loadUnseenLinks || !pool.markSeen) return EMPTY;
  const { links: due, sourceOf } = nextDue(pool, sourceIds, walk, nowMs);
  if (due.length === 0) return EMPTY;
  rememberAsked(walk, due, nowMs);
  const ask = askByKind(due, sourceOf, probe, mcfCard, trudvsemCard);
  const saidGone = new Set<string>();
  const { census, goneVacancyIds, openVacancyIds } = await probeVacancyLinks(due, ask, {
    sample: due.length,
    concurrency: UNSEEN_CONCURRENCY,
    nowMs,
    opened: (ids) =>
      ids.forEach((id) => {
        walk.openedAt.set(sourceOf.get(id)!, nowMs);
        evidence.opened(sourceOf.get(id)!, id, nowMs);
      }),
    mayRetire: (id) => {
      saidGone.add(id);
      return mayRetire(walk, evidence, sourceOf.get(id)!, id, nowMs);
    },
  });
  settleMarks(walk, openVacancyIds, goneVacancyIds);
  noteUnanswered(walk, due, sourceOf, new Set([...openVacancyIds, ...saidGone]), nowMs);
  // B911: открытую, но пропавшую из списка, не открываем каждые сутки.
  openVacancyIds
    .filter((id) => closesByPageOnly(sourceOf.get(id)!))
    .forEach((id) => walk.askedAt.set(id, nowMs + PAGE_OPEN_REPROBE_MS));
  if (goneVacancyIds.length > 0) pool.markExpired(goneVacancyIds, census.checkedAt);
  // B911: ждущая второго «закрыта» по странице виденной не считается.
  const seen = openVacancyIds.filter((id) => !keepUnseen(id));
  pool.markSeen(seen, nowMs);
  const goneSet = new Set(goneVacancyIds);
  tallyCareerSites(due, sourceOf, goneSet);
  return {
    checked: census.checked,
    gone: census.gone,
    open: census.open,
    unknown: census.unknown,
    goneLinks: due.filter((link) => goneSet.has(link.id)),
  };
}
