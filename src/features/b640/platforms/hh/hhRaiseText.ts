import { clockTime } from '../../../../../shared/i18n/dates';
import { t } from '../../../../../shared/i18n/t';
import type { B640HhRaiseState } from '../../../../../shared/b640HhRaise';
import { hhVpnText } from '../../../connections/hhVpn';

export type HhRaiseLine =
  | { readonly state: 'off' }
  | {
      readonly state: 'wait' | 'ok' | 'err';
      readonly text: string;
      readonly action?: 'retry' | 'sign_in' | 'captcha';
    };

const clock = (iso: string) => clockTime(new Date(iso));

/** Время подъёма, если оно ещё впереди; прошедшее не показываем — поднимет сессия приложения, когда будет открыта. */
const ahead = (iso: string | null, now: number): string | null =>
  iso && Date.parse(iso) > now ? clock(iso) : null;

/** Тихая строка состояния: что видит кандидат, без напоминаний. */
export function lineOf(view: B640HhRaiseState, now: number = Date.now()): HhRaiseLine {
  if (!view.connected || !view.enabled) return { state: 'off' };
  if (view.pauseReason === 'logged_out')
    return { state: 'err', text: t('Войдите в hh.ru заново'), action: 'sign_in' };
  // Задание уже стоит в очереди или исполняется: прошлый исход больше не показываем.
  if (view.pending) return { state: 'wait', text: t('Резюме будет поднято') };
  if (view.pauseReason === 'captcha' && view.pausedUntil) {
    return { state: 'wait', text: t('Пауза до {time}: hh.ru попросил капчу', { time: clock(view.pausedUntil) }), action: 'captcha' };
  }
  // «Ещё рано» — не сбой: hh.ru поднимет резюме в следующий срок.
  const tooEarly = view.lastResult?.reason === 'too_early';
  if (view.lastResult?.status === 'error' && !tooEarly) {
    const text = view.lastResult.reason === 'vpn_check' ? hhVpnText() : t('Не поднято');
    return { state: 'err', text, action: 'retry' };
  }
  if (view.lastRaisedAt) {
    const nextAt = ahead(view.nextRaiseAt, now);
    const time = clock(view.lastRaisedAt);
    const text = nextAt
      ? t('Резюме поднято · {time}, следующее ≈ {next}', { time, next: nextAt })
      : t('Резюме поднято · {time}', { time });
    return { state: 'ok', text };
  }
  const firstAt = ahead(view.nextRaiseAt, now);
  if (!firstAt) return { state: 'wait', text: t('Резюме будет поднято') };
  const text = tooEarly
    ? t('Резюме будет поднято · следующее ≈ {time}', { time: firstAt })
    : t('Резюме будет поднято · первое ≈ {time}', { time: firstAt });
  return { state: 'wait', text };
}
