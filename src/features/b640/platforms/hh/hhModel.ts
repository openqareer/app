import type { CandidateConnection } from '../../../coach/coachApi';
import type { HhResumeSnapshot } from '../../../../../shared/hhCandidateSession';
import { formatDay, formatWhen } from '../format';
import { t } from '../../../../../shared/i18n/t';

export interface HhUsage {
  readonly raisedToday: number;
  readonly lastRaisedAt: string | null;
}

export interface HhStat {
  readonly id: string;
  readonly label: string;
  readonly value: string;
}

export type HhView =
  | { readonly kind: 'off' }
  | {
      readonly kind: 'on';
      readonly stats: readonly HhStat[];
      /** Откуда цифры (макет a11, ⓘ у «Аналитики»). */
      readonly source: string;
    };

function importedAt(connection: CandidateConnection): string | null {
  if (connection.status === 'connected') return connection.lastImportedAt;
  if (connection.status === 'imported') return connection.importedAt;
  return null;
}

/**
 * B704: дата строки — когда приложение читало резюме hh.ru в сессии кандидата. Импорт профиля
 * резюме hh.ru не читает, поэтому его дата стоит только до первого чтения и подписана как импорт.
 */
function readStat(
  connection: CandidateConnection,
  snapshot: HhResumeSnapshot | null,
): HhStat | null {
  const read = formatWhen(snapshot?.readAt);
  if (read) return { id: 'loaded', label: t('Резюме прочитаны'), value: read };
  const imported = formatDay(importedAt(connection));
  return imported ? { id: 'loaded', label: t('Профиль загружен с hh.ru'), value: imported } : null;
}

function sourceOf(snapshot: HhResumeSnapshot | null): string {
  const read = formatWhen(snapshot?.readAt);
  if (!snapshot || !read) return t('Подключение hh.ru и журнал действий OpenQareer.');
  const title = snapshot.selected?.title;
  return title
    ? t('hh.ru, страница резюме «{title}», прочитана {read}.', { title, read })
    : t('hh.ru, список резюме, прочитан {read}.', { read });
}

/** Цифры экрана hh.ru только из того, что отдаёт сервер: без выдуманных нулей. */
export function buildHhView(
  connections: readonly CandidateConnection[],
  usage: HhUsage | null,
  snapshot: HhResumeSnapshot | null = null,
): HhView {
  const hh = connections.find((item) => item.platform === 'hh');
  if (!hh || hh.status === 'disconnected') return { kind: 'off' };
  const stats: HhStat[] = [];
  const lastBoost = formatWhen(usage?.lastRaisedAt);
  if (lastBoost) stats.push({ id: 'last', label: t('Последнее поднятие'), value: lastBoost });
  if (usage)
    stats.push({ id: 'today', label: t('Поднятий сегодня'), value: String(usage.raisedToday) });
  const loaded = readStat(hh, snapshot);
  if (loaded) stats.push(loaded);
  return { kind: 'on', stats, source: sourceOf(snapshot) };
}
