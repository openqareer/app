/**
 * Формат работы вакансии: одно правило для каталога, фильтра и ленты главной.
 *
 * - «Удалённо» — по флагу вакансии.
 * - «Гибрид» и «Офис» — по отдельному полю площадки (B954), без него только когда это прямо
 *   написано в названии, месте или тексте.
 * - Иначе формат не указан. «Офис» из отсутствия пометки об удалёнке не выводится никогда.
 */
export type WorkFormat = 'remote' | 'hybrid' | 'office';

/** Значение в таблице фасетов и в `?format=`; `unknown` — формат не указан. */
export const WORK_FORMAT_VALUES = ['remote', 'hybrid', 'office', 'unknown'] as const;
export type StoredWorkFormat = (typeof WORK_FORMAT_VALUES)[number];

/** Значения, которые читатель может выбрать в поле «Формат работы» (кроме «Любой»). */
export const FORMAT_FILTER_VALUES: readonly WorkFormat[] = ['remote', 'hybrid', 'office'];

const HYBRID = /(?<!\p{L})(?:гибрид\p{L}*|hybrid)(?!\p{L})/iu;

/**
 * Прямая пометка об офисе. «Офис-менеджер» и «Office Manager» — названия должностей, а не формат:
 * берутся только устойчивые обороты.
 */
const OFFICE =
  /(?<!\p{L})(?:on-?site|in[- ]office|office[- ]based|work(?:ing)? from (?:the )?office|в офисе|офисный формат|работа в офисе|формат(?: работы)?[:\s-]+офис)(?!\p{L})/iu;

/** Что площадка назвала отдельным полем, когда вакансия не удалённая (B954). */
export type StatedWorkFormat = Exclude<WorkFormat, 'remote'>;

/** Формат карточки из записей склейки: все назвавшие согласны — он, расходятся — не назван (B954). */
export function agreedWorkFormat(
  records: readonly { readonly statedWorkFormat?: StatedWorkFormat }[],
): StatedWorkFormat | undefined {
  const [first, ...rest] = records.flatMap((record) => record.statedWorkFormat ?? []);
  return rest.every((format) => format === first) ? first : undefined;
}

export interface WorkFormatInput {
  readonly isRemote: boolean;
  readonly statedWorkFormat?: StatedWorkFormat;
  readonly title: string;
  readonly summary?: string | null;
  readonly location?: string | null;
}

export function workFormatOf(input: WorkFormatInput): StoredWorkFormat {
  if (input.isRemote) return 'remote';
  if (input.statedWorkFormat) return input.statedWorkFormat;
  const text = `${input.title} ${input.location ?? ''} ${input.summary ?? ''}`;
  if (HYBRID.test(text)) return 'hybrid';
  if (OFFICE.test(text)) return 'office';
  return 'unknown';
}

/** `?format=` of a page; anything else, «any» included, is no filter. */
export function parseFormatFilter(raw: unknown): WorkFormat | undefined {
  return typeof raw === 'string' ? FORMAT_FILTER_VALUES.find((value) => value === raw) : undefined;
}

export const FORMAT_LABEL: Readonly<Record<StoredWorkFormat, string>> = {
  remote: 'Удалённо',
  hybrid: 'Гибрид',
  office: 'Офис',
  unknown: 'Не указан',
};

/** Верхняя граница поля «Зарплата от», рублей в месяц: выше нет ни одной честной вакансии. */
export const SALARY_FILTER_MAX = 10_000_000;

/** `?salary=` of a page: whole rubles a month, 1..SALARY_FILTER_MAX; anything else is no filter. */
export function parseSalaryFilter(raw: unknown): number | undefined {
  if (typeof raw !== 'string' || !/^\d{1,8}$/u.test(raw)) return undefined;
  const value = Number(raw);
  return value >= 1 && value <= SALARY_FILTER_MAX ? value : undefined;
}
