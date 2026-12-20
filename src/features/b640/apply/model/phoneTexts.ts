/** Тексты блоков «Состояния» окна отклика на 390 (apply.html, g06z): только из имеющихся данных. */
import { t } from '../../../../../shared/i18n/t';
import type { ApplicationFunnel } from '../../../applications/applicationsApi';

export function hhConfirmLine(resumeTitle: string | undefined, answers: number): string {
  if (answers === 0) {
    return resumeTitle
      ? t('Письмо и резюме «{resumeTitle}»', { resumeTitle })
      : t('Письмо и резюме');
  }
  return resumeTitle
    ? t(
        'Письмо, резюме «{resumeTitle}» и {answers, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}} анкеты',
        { resumeTitle, answers },
      )
    : t(
        'Письмо, резюме и {answers, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}} анкеты',
        { answers },
      );
}

/** Воронка считает всё время, а не месяц: «за месяц» здесь не пишется. */
export function quotaLine(
  funnel: Pick<ApplicationFunnel, 'applied' | 'responded' | 'interview' | 'offer' | 'rejected'>,
): string {
  const invited = funnel.interview + funnel.offer;
  const sent = funnel.applied + funnel.responded + invited + funnel.rejected;
  return t(
    '{sent, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}, {invited, plural, one {# приглашение} few {# приглашения} many {# приглашений} other {# приглашения}}.',
    { sent, invited },
  );
}

interface Fit {
  readonly status: string;
  readonly matched: readonly string[];
  readonly missing: readonly string[];
}

export function resumeFitLine(fit: Fit | undefined): string | null {
  if (!fit || fit.status === 'unread') return null;
  if (fit.status !== 'fits') {
    return fit.missing.length > 0
      ? t('Есть пропуски: нет {missing}', { missing: fit.missing.join(', ') })
      : null;
  }
  const total = fit.matched.length + fit.missing.length;
  if (total === 0) return null;
  return t(
    'Подходит: {matched} из {total, plural, one {# требования} few {# требований} many {# требований} other {# требования}}',
    { matched: fit.matched.length, total },
  );
}

export const editsReadyLine = (edits: number): string =>
  t(
    '{edits, plural, one {# правка готова} few {# правки готовы} many {# правок готово} other {# правки готовы}} для hh.ru',
    { edits },
  );

export const chatReadyLine = (questions: number): string =>
  t(
    '{questions, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}}, ответы готовы',
    { questions },
  );

export const missingRequiredLine = (questions: readonly string[]): string =>
  t('Ответьте на обязательные: {questions}', {
    questions: questions.map((text) => t('«{text}»', { text })).join(', '),
  });

/** «Ответить · 2 вопроса»: кнопка к вопросам без ответа. */
export const answerLabel = (missing: number): string =>
  t(
    'Ответить · {missing, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}}',
    { missing },
  );

/** «3 ответа анкеты»: строка анкеты в том, что уйдёт. */
export const formAnswersTitle = (answers: number): string =>
  t(
    '{answers, plural, one {# ответ} few {# ответа} many {# ответов} other {# ответа}} анкеты',
    { answers },
  );
