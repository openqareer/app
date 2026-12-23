import { useSyncExternalStore } from 'react';
import { t } from '../../../shared/i18n/t';
import { isHhVpnCheck } from '../../../shared/hhVpnCheck';

export const hhVpnText = (): string =>
  t('hh.ru не открывается через VPN. Выключите VPN для hh.ru и повторите.');

/** Кнопка начала подключения: после проверки VPN — «Повторить». */
export function hhStartLabel(error: string | undefined): string {
  if (error === hhVpnText()) return t('Повторить');
  return error ? t('Подключить снова') : t('Открыть окно входа в hh.ru');
}

/** B868: проверка VPN держится до первого удачного обращения к hh.ru, на любом экране. */
let blocked = false;
const listeners = new Set<() => void>();

function set(next: boolean): void {
  if (blocked === next) return;
  blocked = next;
  listeners.forEach((listener) => listener());
}

export function noteHhFailure(reason: unknown): void {
  if (isHhVpnCheck(reason)) set(true);
}

export function noteHhRead(): void {
  set(false);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const snapshot = () => blocked;

export function useHhVpnBlocked(): boolean {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}
