import type { UnifiedVacancy } from '../../domain/unifiedVacancy';
import type { FeedClient } from '../freehire/feedClient';
import type { FreehireFeed } from '../freehire/feedKit';
import { cbopPlan } from './cbop';
import { fileCursorStore, memoryCursorStore, type CursorStore } from './cursorStore';
import { euresPlan } from './eures';
import { platformCap, type PlatformId } from './flags';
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

/** Место обхода переживает перезапуск: файл рядом с базой. */
export function useCursorFile(databasePath: string): void {
  if (databasePath === ':memory:') return;
  store = fileCursorStore(`${databasePath}.platform-cursors.json`);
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
  const read = (
    client: FeedClient,
    observedAt: string,
    sourceName: string,
    sourceId: string,
    getKnownVacancy?: (id: string) => UnifiedVacancy | undefined,
  ): Promise<PortionResult> =>
    readPortion({
      plan: definition.plan,
      store,
      client,
      context: { observedAt, sourceName },
      sourceId,
      getKnownVacancy,
      limits: {
        ...DEFAULT_LIMITS,
        ...definition.limits,
        cap: platformCap(definition.id),
      },
    });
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
    id: 'cbop',
    name: 'CBOP (oferty.praca.gov.pl)',
    market: 'Польша',
    homeUrl: 'https://oferty.praca.gov.pl/portal/lista-ofert',
    refreshMinutes: 60,
    plan: cbopPlan,
  }),
  platform({
    id: 'eures',
    name: 'EURES',
    market: 'Евросоюз',
    homeUrl: 'https://europa.eu/eures/portal/jv-se/search',
    refreshMinutes: 60,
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
