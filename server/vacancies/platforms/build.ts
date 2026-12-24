import { htmlToFeedText } from '../../connectors/feedText';
import type { UnifiedVacancy } from '../../domain/unifiedVacancy';
import { buildJsonVacancy, isUsableVacancy } from '../jsonVacancyRecord';
import type { BuildEnv } from './partitionReader';

const FRESH_MS = 30 * 24 * 60 * 60_000;

/** Карточку старее срока пула площадки не читают: приём всё равно её отсечёт. */
export const worthDetail = (publishedAt: string, nowMs: number = Date.now()): boolean =>
  nowMs - Date.parse(publishedAt) <= FRESH_MS;

/** Ровно один адрес почты и ничего больше: `?bcc=` и второй адрес в ссылку не попадают. */
export function mailto(value: string): string | undefined {
  const email = value.trim();
  return /^[^\s@?&#%,;:<>"'()]+@[^\s@?&#%,;:<>"'()./]+(?:\.[^\s@?&#%,;:<>"'()./]+)+$/.test(email)
    ? `mailto:${email}`
    : undefined;
}

/** Отмена чтения — не «карточка не открылась»: она уходит наверх. */
export const isCancelled = (error: unknown): boolean =>
  error instanceof Error && error.name === 'AbortError';

export interface PlatformRecord {
  readonly externalId: string;
  readonly title: string;
  readonly company: string;
  readonly url: string;
  readonly location?: string;
  readonly remote?: boolean;
  /** Что известно из списка. */
  readonly summary: string;
  /** Весь текст вакансии со всеми разделами; без него вакансия без `fullDescription`. */
  readonly full?: string;
  readonly publishedAt: string;
  readonly salary?: UnifiedVacancy['salary'];
  readonly employmentType?: string;
  readonly applyUrl?: string;
}

/** Секции вакансии одним текстом; пустые пропускаются. */
export function sections(
  parts: ReadonlyArray<readonly [string, string | undefined | null]>,
): string {
  return parts
    .map(([title, body]) => [title, htmlToFeedText(body ?? '').trim()] as const)
    .filter(([, body]) => body)
    .map(([title, body]) => (title ? `${title}\n${body}` : body))
    .join('\n\n');
}

export function platformVacancy(env: BuildEnv, row: PlatformRecord): UnifiedVacancy | undefined {
  const known = env.known(row.externalId);
  const full = row.full || known?.fullDescription;
  const vacancy = buildJsonVacancy({
    sourceId: env.sourceId,
    context: env.context,
    externalId: row.externalId,
    title: row.title,
    company: row.company,
    location: row.location?.trim() || undefined,
    isRemote: row.remote ?? /remote|удал|дистанц/i.test(row.location ?? ''),
    description: full || row.summary || known?.description || '',
    fullDescription: full || undefined,
    skills: [],
    employmentType: row.employmentType,
    salary: row.salary,
    url: row.url,
    publishedAt: row.publishedAt,
    applyUrl: row.applyUrl || known?.applyUrl,
  });
  return isUsableVacancy(vacancy) ? vacancy : undefined;
}

/** Столько неответов подряд — площадка закрылась: дальше в неё не стучимся. */
const MAX_SILENT = 5;
const BLOCKED = /\b(403|429)\b/;

/**
 * Неответ страницы вакансии: запись не берётся и прочтётся в следующем обходе. Отказ площадки и
 * неответы подряд роняют опрос.
 */
export function silenceGuard() {
  let silent = 0;
  return {
    answered(): void {
      silent = 0;
    },
    failed(error: unknown, detailFailed: () => void): undefined {
      silent += 1;
      const closed = BLOCKED.test(String(error)) || silent >= MAX_SILENT;
      if (closed) silent = 0;
      if (isCancelled(error) || closed) throw error;
      detailFailed();
      return undefined;
    },
  };
}
