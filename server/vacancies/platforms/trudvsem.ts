import type { UnifiedVacancy } from '../../domain/unifiedVacancy';
import { normalizeJsonSource } from '../jsonSourceAdapters';
import { asArray, record, stringList, text } from '../jsonVacancyRecord';
import { sections } from './build';
import type { PlatformPlan } from './partitionReader';
import { isoSeconds, splitWindow, type TimeWindow } from './timeWindows';

/**
 * «Работа России» целиком: официальный API открытых данных. Один запрос отдаёт не больше
 * 10 000 записей (`offset` — номер страницы 0..99), поэтому выдача режется отрезками времени
 * изменения. Свежее читается каждый опрос от последнего прочитанного времени, остальное —
 * продолжением обхода, от новых к старым.
 * Контакты не читаются (B647).
 */
const API = 'https://opendata.trudvsem.ru/api/v1/vacancies';
const PAGE = 100;
const MAX_PAGES = 100;
const HISTORY_FROM = '2019-01-01T00:00:00Z';

/** Все разделы вакансии: общий разбор площадки берёт только обязанности и требования. */
export function trudvsemText(job: Record<string, unknown>): string {
  const requirement = record(job.requirement);
  const experience = text(requirement.experience);
  return sections([
    ['Обязанности', text(job.duty)],
    ['Требования', text(job.requirements)],
    ['Квалификация', text(job.qualification)],
    ['Образование', text(requirement.education)],
    ['Опыт работы, лет', experience],
    ['Навыки', stringList(job.skills).join(', ')],
    ['График', [text(job.schedule), text(job.scheduleTypeComment)].filter(Boolean).join('. ')],
    ['Смены', stringList(job.shift).join(', ')],
    ['Условия труда', text(job.conditions)],
    [
      'Дополнительно',
      [job.term]
        .flat()
        .map((item) => text(record(item).text))
        .filter(Boolean)
        .join('\n'),
    ],
    ['Социальный пакет', text(job.benefit)],
    ['Для кого', text(job.social_protected)],
    ['Медицинские документы', text(job.medicalDocuments)],
  ]);
}

export interface TrudvsemItem {
  readonly vacancy: UnifiedVacancy;
  readonly full: string;
  /** `date_modify` записи. */
  readonly changedAt?: number;
}

export const trudvsemPlan: PlatformPlan<TimeWindow, TrudvsemItem> = {
  // Свежее окно ограничено: часто меняемая вакансия может выпасть из двух обходов подряд
  // живой, поэтому по списку не снимается, остаётся срок 30 дней.
  dropsByWalk: false,
  roots: (nowMs) => [{ from: HISTORY_FROM, to: isoSeconds(nowMs) }],
  fresh: { part: (window) => window, changedAt: ({ changedAt }) => changedAt },
  maxPerPartition: PAGE * MAX_PAGES,
  split: splitWindow,
  losslessSplit: true,
  idOf: ({ vacancy }) => vacancy.id.slice('src-trudvsem:'.length),
  maxPages: MAX_PAGES,
  pageDelayMs: 1_000,
  async readPage(client, window, page) {
    const url = new URL(API);
    url.searchParams.set('limit', String(PAGE));
    url.searchParams.set('offset', String(page));
    url.searchParams.set('modifiedFrom', window.from);
    url.searchParams.set('modifiedTo', window.to);
    const payload = record(await client.getJson(url.toString()));
    const rows = asArray(record(payload.results).vacancies);
    const jobs = new Map(
      (rows ?? []).map((row) => {
        const job = record(record(row).vacancy);
        return [`src-trudvsem:${text(job.id)}` as string, job] as const;
      }),
    );
    const items = normalizeJsonSource('src-trudvsem', payload, {
      observedAt: new Date().toISOString(),
    }).map((vacancy) => {
      const job = jobs.get(vacancy.id);
      const changedAt = Date.parse(text(job?.date_modify) ?? '');
      return {
        vacancy,
        full: job ? trudvsemText(job) : '',
        ...(Number.isFinite(changedAt) ? { changedAt } : {}),
      };
    });
    return {
      items,
      total: Number(record(payload.meta).total) || 0,
      received: rows?.length ?? 0,
      more: (rows?.length ?? 0) === PAGE && page + 1 < MAX_PAGES,
    };
  },
  async build({ vacancy, full }, env) {
    return {
      ...vacancy,
      ...(full ? { description: full, fullDescription: full } : {}),
      provenance: {
        ...vacancy.provenance,
        observedAt: env.context.observedAt,
        sourceName: env.context.sourceName,
      },
    };
  },
};
