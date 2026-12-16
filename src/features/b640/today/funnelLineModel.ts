import { t } from '../../../../shared/i18n/t';
import type { ApplicationView } from '../../applications/applicationsApi';
import { applicationReachedStage } from '../../applications/pipelineAnalytics';
import { wasSent } from '../responses/model/sentState';
import { longDate } from '../responses/model/responseRow';

function sentAt(application: ApplicationView): number {
  return new Date(application.appliedAt ?? application.createdAt).getTime();
}

/**
 * B650 s05b: строка пути откликов в полосе статуса — «С 2 октября: 13 откликов → 1 интервью →
 * 1 оффер». Считает отклики, отправленные с выбора статуса (без даты — с первого отклика);
 * интервью — дошедшие до интервью или оффера, в том числе потом отклонённые. Откликов нет — `null`.
 */
export function funnelLine(
  applications: readonly ApplicationView[],
  statusSince: string | null,
): string | null {
  const from = statusSince ? new Date(statusSince).getTime() : Number.NEGATIVE_INFINITY;
  const sent = applications.filter(
    (item) => wasSent(item) && Number.isFinite(sentAt(item)) && sentAt(item) >= from,
  );
  if (sent.length === 0) return null;
  const start = statusSince ?? new Date(Math.min(...sent.map(sentAt))).toISOString();
  const offers = sent.filter((item) => applicationReachedStage(item, 'offer')).length;
  const interviews = sent.filter(
    (item) => applicationReachedStage(item, 'interview') || applicationReachedStage(item, 'offer'),
  ).length;
  return [
    t(
      'С {date}: {count, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}',
      { date: longDate(start), count: sent.length },
    ),
    t(
      '{interviews, plural, one {# интервью} few {# интервью} many {# интервью} other {# интервью}}',
      { interviews },
    ),
    t('{offers, plural, one {# оффер} few {# оффера} many {# офферов} other {# оффера}}', {
      offers,
    }),
  ].join(' → ');
}
