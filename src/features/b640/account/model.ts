import { clockTime, dayMonth } from '../../../../shared/i18n/dates';
import { t } from '../../../../shared/i18n/t';
import type { AccountSnapshot } from '../../coach/cabinetTypes';
import type { AuthUser, CandidateConnection } from '../../coach/coachApi';
import type { NotificationChannelPreference } from '../../account/notificationPreferencesApi';
import type { B640PreferenceKey } from './invitationPreferenceApi';

export type AccountSession = AccountSnapshot['sessions'][number];

/**
 * Почта подтверждена, если сервер не говорит обратного: без поля проверка не требуется
 * (тестовый или доверенный адрес) — так же решает сервер (`requireVerifiedEmail`, B774).
 * Неподтверждённая почта в кабинет не попадает: `App` ведёт её на /verify-email.
 */
export function emailConfirmed(session: Pick<AuthUser, 'emailVerified'>): boolean {
  return session.emailVerified !== false;
}

export function securitySummary(devices: number): string {
  return t(
    'Пароль, двухфакторная защита, {devices, plural, one {# устройство} few {# устройства} many {# устройств} other {# устройства}}',
    { devices },
  );
}

export function devicesTitle(devices: number): string {
  return t('Устройства · {devices}', { devices });
}

export const PLATFORM_NAME: Readonly<Record<CandidateConnection['platform'], string>> = {
  hh: 'hh.ru',
  linkedin: 'LinkedIn',
};

/** «hh.ru и LinkedIn подключены» в списке разделов. */
export function connectionsSummary(connections: readonly CandidateConnection[]): string {
  const names = connections
    .filter((item) => item.status === 'connected')
    .map((item) => PLATFORM_NAME[item.platform]);
  if (names.length === 0) return t('Площадки не подключены');
  return names.length === 1
    ? t('{name} подключён', { name: names[0] })
    : t('{first} и {last} подключены', { first: names.slice(0, -1).join(', '), last: names.at(-1) });
}

export function connectionLine(connection: CandidateConnection): string {
  if (connection.status === 'connected') {
    return connection.account ? t('{account} · подключено', { account: connection.account }) : t('подключено');
  }
  return connection.status === 'imported' ? t('данные загружены, вход не выполнен') : t('не подключено');
}

export interface ConnectedInput {
  readonly emailVerified: boolean;
  readonly connections: readonly CandidateConnection[];
  /** Подключён ли Telegram; `null` — канала нет, в счёт он не идёт. */
  readonly telegram: boolean | null;
}

/** «Подключено 3 из 4»: почта, площадки и Telegram. */
export function connectedCount(input: ConnectedInput): { connected: number; total: number } {
  const platforms = input.connections.filter((item) => item.status === 'connected').length;
  return {
    connected: Number(input.emailVerified) + platforms + Number(input.telegram === true),
    total: 3 + Number(input.telegram !== null),
  };
}

const DAY_MS = 86_400_000;

/** «сегодня, 09:12», «вчера, 22:40» или «3 ноября»; `null` — дата не разобрана. */
function whenLabel(iso: string, now: Date): string | null {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (date.getTime() >= startOfToday) return t('сегодня, {time}', { time: clockTime(date) });
  if (date.getTime() >= startOfToday - DAY_MS) return t('вчера, {time}', { time: clockTime(date) });
  return dayMonth(date);
}

export function updatedLine(iso: string, now: Date = new Date()): string | null {
  const when = whenLabel(iso, now);
  return when ? t('Обновлено {when}', { when }) : null;
}

/** g36: адрес входа перед остальной строкой; без адреса — только она. */
export function withIp(session: AccountSession, line: string): string {
  return session.ip ? `${session.ip} · ${line}` : line;
}

export function deviceLine(session: AccountSession, now: Date = new Date()): string {
  const when = session.current ? t('сейчас · эта сессия') : (whenLabel(session.lastSeenAt, now) ?? t('давно'));
  return withIp(session, when);
}

/** Сервер хранит подпись устройства по-русски; названия программ остаются своими. */
export function deviceLabelText(label: string): string {
  return label
    .replace('Приложение OpenQareer', t('Приложение OpenQareer'))
    .replace('приложение OpenQareer', t('приложение OpenQareer'))
    .replace('Яндекс Браузер', t('Яндекс Браузер'));
}

export function deviceName(session: AccountSession): string {
  if (session.deviceLabel) return deviceLabelText(session.deviceLabel);
  return session.current ? t('Это устройство') : t('Другое устройство');
}

export interface NotificationRow {
  readonly key: B640PreferenceKey;
  readonly label: string;
}

/** События, которые умеет присылать сервер, в порядке макета N2. */
export const NOTIFICATION_ROWS: readonly NotificationRow[] = [
  { key: 'ev-invitation', label: t('Приглашения') },
  { key: 'ev-reply', label: t({ id: 'notify.replies', message: 'Ответы' }) },
  { key: 'ev-reminder', label: t('Напоминания') },
  { key: 'ev-approval', label: t('Письмо на одобрение') },
  { key: 'ev-delivery-error', label: t('Сбой отклика') },
  { key: 'ev-target-company', label: t('Вакансии нужных компаний') },
  { key: 'ev-weekly-digest', label: t('Итоги недели') },
];

export const CHANNEL_LABEL = { app: t('Приложение'), email: t('Почта'), telegram: 'Telegram' } as const;
export type NotificationChannel = keyof typeof CHANNEL_LABEL;

const CHANNEL_PLACE: Readonly<Record<NotificationChannel, string>> = {
  app: t('в приложении'),
  email: t('на почту'),
  telegram: t('в Telegram'),
};

/** «В приложении и на почту» в списке разделов; не привязанный Telegram не называем. */
export function notificationsSummary(
  preferences: readonly NotificationChannelPreference[],
  telegramConnected = true,
): string {
  const places = (Object.keys(CHANNEL_PLACE) as NotificationChannel[])
    .filter((channel) => channel !== 'telegram' || telegramConnected)
    .filter((channel) => preferences.some((item) => item[channel]))
    .map((channel) => CHANNEL_PLACE[channel]);
  if (places.length === 0) return t('Выключены');
  const text = places.length === 1 ? places[0] : t('{join} и {last}', { join: places.slice(0, -1).join(', '), last: places.at(-1) });
  return text.charAt(0).toUpperCase() + text.slice(1);
}
