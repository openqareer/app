import type { DatabaseSync } from 'node:sqlite';

import { asksToWait, type WorkdayDetailFetch } from './detailFetch';
import { REMOTE_RE } from './freehire/feedKit';
import { oracleCard, oracleDetailUrl, oracleText } from './freehire/oracleBulkDetail';
import { asArray, record, text } from './jsonVacancyRecord';
import type { ProbeAnswer, RestoreItem, RestoreProbe } from './restoreRemoved';

/** Ещё одно место в запросе занимает контрольная карточка. */
const BATCH = 49;

function fieldsOf(item: unknown): ProbeAnswer {
  const card = record(item);
  const location = text(card.PrimaryLocation).trim();
  const posted = Date.parse(text(card.ExternalPostedStartDate));
  return {
    kind: 'open',
    fields: {
      title: text(card.Title),
      ...(location ? { location } : {}),
      remote: REMOTE_RE.test(text(card.WorkplaceTypeCode)),
      description: oracleText(item),
      publishedAt: Number.isFinite(posted) ? new Date(posted).toISOString() : '',
    },
  };
}

/**
 * Карточка пришла — открыта, в том числе без даты начала. Не пришла — закрыта только при
 * пришедшей контрольной из свежего списка; иначе спрашивается позже.
 */
export function oracleRestoreProbe(
  database: DatabaseSync,
  fetchDetail: WorkdayDetailFetch,
): RestoreProbe {
  const control = database.prepare(
    'SELECT card_id FROM vacancy_absent_control WHERE base = ? ORDER BY read_at DESC LIMIT 1',
  );
  return {
    batchSize: BATCH,
    accepts: (item: RestoreItem) =>
      ORACLE_SOURCE.test(item.sourceId) &&
      oracleCard(item.url)?.id === item.id.slice(item.sourceId.length + 1),
    batchKey: (item: RestoreItem) => oracleCard(item.url)?.base,
    async ask(items) {
      const base = oracleCard(items[0]!.url)!.base;
      const ids = items.map((item) => oracleCard(item.url)!.id);
      const controlId = (control.get(base) as { card_id: string } | undefined)?.card_id;
      const unanswered = new Map<string, ProbeAnswer>();
      let response;
      try {
        const asked = [...new Set([...(controlId ? [controlId] : []), ...ids])];
        response = await fetchDetail(oracleDetailUrl(base, asked), 'json');
      } catch {
        return unanswered;
      }
      if (asksToWait(response, false)) return 'throttled';
      const body = record(response.payload);
      const cards = response.status === 200 ? asArray(body.items) : undefined;
      if (!cards || body.hasMore === true) return unanswered;
      const found = new Map(cards.map((card) => [text(record(card).Id), card]));
      const trusted = controlId !== undefined && found.has(controlId);
      return new Map(
        items.map((item, index): [string, ProbeAnswer] => {
          const card = found.get(ids[index]!);
          if (card) return [item.id, fieldsOf(card)];
          return [item.id, { kind: trusted ? 'closed' : 'retry' }];
        }),
      );
    },
  };
}

/** Строка списка: `источник \t площадка \t раздел \t номера через запятую`. */
export function* oracleRestoreItems(list: string): Generator<RestoreItem> {
  for (const line of list.split('\n')) {
    const [sourceId, host, site, numbers] = line.trim().split('\t');
    if (!sourceId || !host || !site || !numbers) continue;
    for (const number of numbers.split(',')) {
      yield {
        sourceId,
        id: `${sourceId}:${number}`,
        url: `https://${host}/hcmUI/CandidateExperience/en/sites/${site}/job/${number}`,
      };
    }
  }
}

const ORACLE_SOURCE = /^(ats-oracle-|src-fh-oracle-)/u;

/**
 * Площадка → доски Oracle на ней. Двойников ищут на каждый номер, а источников в проде 255 тысяч
 * (замер 25.12: проход по всем — до 1,3 с на номер), поэтому карта строится раз.
 */
export function oracleBoardsByHost(
  sources: Iterable<{ readonly id: string; readonly targetUrl: string }>,
): ReadonlyMap<string, readonly string[]> {
  const byHost = new Map<string, string[]>();
  for (const source of sources) {
    if (!ORACLE_SOURCE.test(source.id) || !URL.canParse(source.targetUrl)) continue;
    const host = new URL(source.targetUrl).hostname.toLowerCase();
    const boards = byHost.get(host);
    if (boards) boards.push(source.id);
    else byHost.set(host, [source.id]);
  }
  return byHost;
}

/** Ключ env-set: пусто, 0 или не число — возврат выключен. */
export function restoreAskLimit(raw: string | undefined): number {
  return /^\d{1,6}$/u.test(raw ?? '') ? Number(raw) : 0;
}
