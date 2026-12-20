import { t } from '../../../../../../shared/i18n/t';
import type { VacancyFitView } from '../../../../../../shared/vacancyFit';
import { vacancyFitPercent, vacancyFitTier } from '../../../../../../shared/vacancyFitPercent';
import { fitRows, wishRows, type FitRow } from '../fitRows';

/** Строка требования макета g16: значок по виду, под ней факт из профиля или «Нет в опыте». */
export interface ReqLine {
  readonly id: string;
  readonly text: string;
  readonly kind: 'yes' | 'part' | 'no' | 'unk';
  readonly note: string;
  /** «Проверить» — только у неизвестного пожелания. */
  readonly check: boolean;
}

function factOf(row: FitRow): string {
  const mark = t('частично');
  if (!row.evidence.startsWith(mark)) return row.evidence;
  return row.evidence.slice(mark.length).replace(/^ · /u, '');
}

function countedLine(row: FitRow): ReqLine {
  const base = { id: row.id, text: row.text, check: false };
  const fact = factOf(row);
  if (row.status === 'matched') {
    return { ...base, kind: 'yes', note: fact ? t('Есть: {fact}', { fact }) : t('Есть') };
  }
  if (row.status === 'partial') {
    return { ...base, kind: 'part', note: fact ? t('Частично: {fact}', { fact }) : t('Частично') };
  }
  return { ...base, kind: 'no', note: t('Нет в опыте') };
}

export function countedLines(view: VacancyFitView | undefined): readonly ReqLine[] {
  return fitRows(view).map(countedLine);
}

/** Пожелания «будет плюсом»: частично — с фактом, остальное неизвестно и проверяется. */
export function wishLines(view: VacancyFitView | undefined): readonly ReqLine[] {
  return wishRows(view).map((row) =>
    row.status === 'partial'
      ? { ...countedLine(row), check: false }
      : { id: row.id, text: row.text, kind: 'unk', note: t('Неизвестно'), check: true },
  );
}

/** «6 из 7 требований есть в вашем опыте». */
export function fitTitle(view: VacancyFitView): string {
  const { matched, total } = view.result!.coverage;
  return t(
    '{matched} из {total, plural, one {# требования} other {# требований}} есть в вашем опыте',
    { matched, total },
  );
}

/** Текст «Как посчитано»: тот же счёт, что делает сервер (частичное — половина). */
export function howText(view: VacancyFitView): string {
  const percent = vacancyFitPercent(view) ?? 0;
  const { matched, total, partial = 0 } = view.result!.coverage;
  return [
    t(
      'Процент показывает, сколько требований вакансии есть в вашем опыте: {matched} из {total} дают {percent} %.',
      { matched, total, percent },
    ),
    partial > 0 ? t('Частичное совпадение считаем за половину.') : '',
    t('Пожелания «будет плюсом» процент не снижают.'),
  ]
    .filter(Boolean)
    .join(' ');
}

const OPENING = {
  hi: t('Стоит откликаться'),
  good: t('Стоит откликаться'),
  mid: t('Можно откликаться с оговоркой'),
  low: t('Скорее не стоит'),
} as const;

/** Первое требование, которого в опыте нет: о нём спрашивают и к нему готовятся. */
export function gapLine(view: VacancyFitView | undefined): ReqLine | undefined {
  return countedLines(view).find((line) => line.kind === 'no');
}

/** Совет под заголовком: решение, самое сильное совпадение и к чему готовиться. */
export function adviceText(view: VacancyFitView): string {
  const percent = vacancyFitPercent(view) ?? 0;
  const opening = OPENING[vacancyFitTier(percent)];
  const lines = countedLines(view);
  const strongest = lines.find((line) => line.kind === 'yes');
  const head = strongest
    ? t('{opening}: сильнее всего совпадает «{text}».', { opening, text: strongest.text })
    : `${opening}.`;
  const weak = gapLine(view) ?? lines.find((line) => line.kind === 'part');
  return weak ? `${head} ${t('Спросят про «{text}».', { text: weak.text })}` : head;
}

/** Совет ИИ-консультанта «с оговоркой» (40–59 %); иначе `null`. */
export function caveatText(view: VacancyFitView): string | null {
  const percent = vacancyFitPercent(view);
  if (percent === null || vacancyFitTier(percent) !== 'mid') return null;
  const weak = gapLine(view) ?? countedLines(view).find((line) => line.kind === 'part');
  return weak
    ? t('Не всё есть в опыте: «{text}». Напишите в письме, как быстро осваивали новое.', {
        text: weak.text,
      })
    : null;
}

/** «В вакансии 2 требования. Сравните текст с опытом сами.» */
export function fewText(view: VacancyFitView | undefined, phone = false): string {
  const count = fitRows(view).length;
  const head =
    count > 0
      ? t(
          'В вакансии {count, plural, one {# требование} few {# требования} many {# требований} other {# требования}}.',
          { count },
        )
      : '';
  // Макет 390 оставляет только число требований.
  if (phone && head) return head;
  return [head, t('Сравните текст с опытом сами.')].filter(Boolean).join(' ');
}
