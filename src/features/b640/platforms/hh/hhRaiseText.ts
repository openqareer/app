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

/** Причина, с которой кандидат может что-то сделать; без неё — только «Не поднято». */
function failureText(reason: string | null): string {
  if (reason === 'vpn_check') return hhVpnText();
  if (reason === 'no_resume') return t('Не поднято: этого резюме нет в вашем списке на hh.ru');
  if (reason === 'no_button')
    return t('Не поднято: у этого резюме на hh.ru нет кнопки «Поднять в поиске»');
  return t('Не поднято');
}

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
    return { state: 'err', text: failureText(view.lastResult.reason), action: 'retry' };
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
