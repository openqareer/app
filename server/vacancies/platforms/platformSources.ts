import type { UnifiedVacancy } from '../../domain/unifiedVacancy';
import type { FeedClient } from '../freehire/feedClient';
import type { FreehireFeed } from '../freehire/feedKit';
import { fileCursorStore, memoryCursorStore, type CursorStore } from './cursorStore';
import { cathoPlan } from './catho';
import { cbopPlan } from './cbop';
import { euresPlan } from './eures';
import { useMissedFile } from '../freehire/missedStore';
import { useWalkFile } from '../freehire/walkStore';
import { useGoneFile } from './goneStore';
import { jobkoreaPlan } from './jobkorea';
import { saraminPlan } from './saramin';
import { jobschPlan, shinePlan, xingPlan } from './sitemapPlatforms';
import { platformCap, type PlatformId } from './flags';
import { countNew, takePlatformRoom, watchPlatformDisk } from './newPlatformRoom';
import { jobBankPlan } from './jobbankCanada';
import { jobtechPlan } from './jobtech';
import {
  DEFAULT_LIMITS,
  readPortion,
  type PlatformPlan,
  type PortionResult,
  type ReaderLimits,
} from './partitionReader';

let store: CursorStore = memoryCursorStore();

let countHeld: (sourceId: string) => Promise<number> = async () => 0;

/** Сколько карточек площадки уже в пуле: по этому держится её предел. */
export function useHeldCount(count: (sourceId: string) => Promise<number>): void {
  countHeld = count;
}

/** Место обхода переживает перезапуск: файл рядом с базой. */
export function useCursorFile(databasePath: string): void {
  if (databasePath === ':memory:') return;
  store = fileCursorStore(`${databasePath}.platform-cursors.json`);
  useGoneFile(databasePath);
  useMissedFile(databasePath);
  useWalkFile(databasePath);
  watchPlatformDisk(databasePath);
}

interface Platform<P, I> {
  readonly id: PlatformId;
  readonly name: string;
  readonly market: string;
  readonly homeUrl: string;
  readonly refreshMinutes: number;
  readonly plan: PlatformPlan<P, I>;
  readonly limits?: Partial<ReaderLimits>;
}

export function platform<P, I>(definition: Platform<P, I>) {
  const read = async (
    client: FeedClient,
    observedAt: string,
    sourceName: string,
    sourceId: string,
    getKnownVacancy?: (id: string) => UnifiedVacancy | undefined,
  ): Promise<PortionResult> => {
    const limits = { ...DEFAULT_LIMITS, ...definition.limits, cap: platformCap(definition.id) };
    const held = await countHeld(sourceId);
    const room = takePlatformRoom(definition.id, {
      cap: limits.cap,
      held,
      perRead: limits.maxItems,
      nowMs: Date.now(),
    });
    let taken = 0;
    try {
      const portion = await readPortion({
        plan: definition.plan,
        held,
        store,
        client,
        context: { observedAt, sourceName },
        sourceId,
        getKnownVacancy,
        limits: { ...limits, cap: room.cap },
      });
      taken = countNew(portion.vacancies, getKnownVacancy);
      return portion;
    } finally {
      room.settle(taken);
    }
  };
  return { ...definition, read };
}

export const PLATFORMS = [
  platform({
    id: 'jobtech',
    name: 'Platsbanken (JobTech)',
    market: 'Швеция',
    homeUrl: 'https://arbetsformedlingen.se/platsbanken/',
    refreshMinutes: 60,
    plan: jobtechPlan,
  }),
  platform({
    id: 'eures',
    name: 'EURES',
    market: 'Евросоюз',
    homeUrl: 'https://europa.eu/eures/portal/jv-se/search',
    // Crawl-delay 10 с: за чтение выходит 50 карточек, поэтому читается чаще.
    refreshMinutes: 15,
    plan: euresPlan,
  }),
  platform({
    id: 'jobbankca',
    name: 'Job Bank (Канада)',
    market: 'Канада',
    homeUrl: 'https://www.jobbank.gc.ca/jobsearch/',
    refreshMinutes: 30,
    plan: jobBankPlan,
    // robots.txt просит 5 с на запрос: в опрос помещается около 70 карточек.
    limits: { maxDetails: 60 },
  }),
  platform({
    id: 'shine',
    name: 'Shine',
    market: 'Индия',
    homeUrl: 'https://www.shine.com/',
    refreshMinutes: 60,
    plan: shinePlan,
  }),
  platform({
    id: 'xing',
    name: 'XING Jobs',
    market: 'Германия',
    homeUrl: 'https://www.xing.com/jobs',
    refreshMinutes: 60,
    plan: xingPlan,
  }),
  platform({
    id: 'jobsch',
    name: 'jobs.ch',
    market: 'Швейцария',
    homeUrl: 'https://www.jobs.ch/en/vacancies/',
    refreshMinutes: 60,
    plan: jobschPlan,
  }),
  platform({
    id: 'cbop',
    name: 'CBOP (oferty.praca.gov.pl)',
    market: 'Польша',
    homeUrl: 'https://oferty.praca.gov.pl/portal/lista-ofert',
    refreshMinutes: 60,
    plan: cbopPlan,
  }),
  platform({
    id: 'saramin',
    name: 'Saramin',
    market: 'Южная Корея',
    homeUrl: 'https://www.saramin.co.kr/',
    refreshMinutes: 60,
    plan: saraminPlan,
    // Две паузы по полсекунды на карточку: в шесть минут опроса помещается около 600.
    limits: { maxDetails: 500 },
  }),
  platform({
    id: 'catho',
    name: 'Catho',
    market: 'Бразилия',
    homeUrl: 'https://www.catho.com.br/vagas/',
    refreshMinutes: 60,
    plan: cathoPlan,
    limits: { maxDetails: 500 },
  }),
  platform({
    id: 'jobkorea',
    name: 'JobKorea',
    market: 'Южная Корея',
    homeUrl: 'https://www.jobkorea.co.kr/',
    refreshMinutes: 60,
    plan: jobkoreaPlan,
    // Два запроса на вакансию, не чаще одного в секунду.
    limits: { maxDetails: 150 },
  }),
] as const;

export const PLATFORM_FEEDS: readonly (FreehireFeed & {
  readonly platformId: PlatformId;
  readonly refreshMinutes: number;
})[] = PLATFORMS.map((p) => ({
  id: p.id,
  platformId: p.id,
  refreshMinutes: p.refreshMinutes,
  name: p.name,
  company: '',
  market: p.market,
  homeUrl: p.homeUrl,
  pageDelayMs: p.plan.pageDelayMs,
  list: (client, context, sourceId, getKnownVacancy) =>
    p.read(client, context.observedAt, context.sourceName ?? p.name, sourceId, getKnownVacancy),
}));
