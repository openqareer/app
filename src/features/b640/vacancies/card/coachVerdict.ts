import { t } from '../../../../../shared/i18n/t';
import type { VacancyFitView } from '../../../../../shared/vacancyFit';
import { vacancyFitPercent, vacancyFitTier } from '../../../../../shared/vacancyFitPercent';
import { fitRows, type FitRow } from './fitRows';

/**
 * «Вывод консультанта» на шаге «Отклик» (a02d) из того же разбора требований,
 * что и процент, без вызова модели: решение, самое сильное совпадение и вопрос,
 * к которому готовиться. Названия требований в кавычках — без склонения.
 */

const OPENING: Record<ReturnType<typeof vacancyFitTier>, string> = {
  hi: t('Стоит откликаться'),
  good: t('Стоит откликаться'),
  mid: t('Можно откликаться с оговоркой'),
  low: t('Скорее не стоит'),
};

interface Ranked extends FitRow {
  readonly rank: number;
}

/** Обязательное требование первым, затем важное, затем по порядку текста. */
function ranked(view: VacancyFitView, rows: readonly FitRow[]): Ranked[] {
  const byId = new Map(view.requirements.map((item) => [item.id, item]));
  return rows
    .map((row) => {
      const requirement = byId.get(row.id);
      const mandatory = requirement?.hard || requirement?.stopFactor ? 2 : 0;
      return { ...row, rank: mandatory + (requirement?.importance === 'high' ? 1 : 0) };
    })
    .sort((a, b) => b.rank - a.rank);
}

function question(missing: Ranked | undefined, partial: Ranked | undefined): string | null {
  if (missing)
    return t('Спросят про «{text}» — в профиле этого нет, готовьте честный ответ.', {
      text: missing.text,
    });
  if (partial)
    return t('Спросят про «{text}» — в профиле это есть частично, подготовьте пример.', {
      text: partial.text,
    });
  return null;
}

interface Verdict {
  readonly opening: string;
  readonly count: string;
  readonly rows: readonly Ranked[];
}

function verdictOf(view: VacancyFitView | undefined): Verdict | null {
  const percent = vacancyFitPercent(view);
  if (percent === null) return null;
  const { matched, total } = view!.result!.coverage;
  return {
    opening: OPENING[vacancyFitTier(percent)],
    count: t('{matched} из {total} требований есть в профиле', { matched, total }),
    rows: ranked(view!, fitRows(view)),
  };
}

export function coachVerdict(view: VacancyFitView | undefined): string | null {
  const verdict = verdictOf(view);
  if (!verdict) return null;
  const { opening, count, rows } = verdict;
  const strongest = rows.find((row) => row.status === 'matched');
  const head = strongest
    ? t('{opening}: {count}, самое сильное — «{text}».', { opening, count, text: strongest.text })
    : t('{opening}: {count}.', { opening, count });
  const tail = question(
    rows.find((row) => row.status === 'unmatched'),
    rows.find((row) => row.status === 'partial'),
  );
  return tail ? `${head} ${tail}` : head;
}

/** Окно «Почему N %» (v04o): «Стоит откликаться: 6 из 7 требований есть в профиле, включая …». */
export function fitSheetVerdict(view: VacancyFitView | undefined): string | null {
  const verdict = verdictOf(view);
  if (!verdict) return null;
  const strongest = verdict.rows.find((row) => row.status === 'matched');
  const { opening, count } = verdict;
  return strongest
    ? t('{opening}: {count}, включая «{text}».', { opening, count, text: strongest.text })
    : t('{opening}: {count}.', { opening, count });
}
