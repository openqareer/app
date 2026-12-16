import { useEffect, useRef, useState } from 'react';
import { getCandidateCheckout, type CandidateCheckout } from '../../tariffs/tariffUpgradeApi';

const POLL_MS = 3_000;
const LIMIT_MS = 10 * 60_000;
const STORED = 'oq:pending-checkout';
const STORED_TTL_MS = 60 * 60_000;

export const paymentSettled = (checkout: CandidateCheckout | null) =>
  checkout?.status === 'paid' || checkout?.status === 'failed';

/** Счёт дочитывается сам: сразу (если `immediate`) и каждые три секунды, пока не оплачен или не отклонён. */
export function usePaymentWatch(
  invoiceId: number | null,
  onChange: (checkout: CandidateCheckout) => void,
  immediate = false,
): void {
  const latest = useRef(onChange);
  latest.current = onChange;
  useEffect(() => {
    if (invoiceId === null) return undefined;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const startedAt = Date.now();
    const check = async () => {
      // Сбой сети не ошибка экрана: следующий заход повторит.
      let checkout: CandidateCheckout | null = null;
      try {
        checkout = await getCandidateCheckout(invoiceId);
      } catch {
        checkout = null;
      }
      if (stopped) return;
      if (checkout) latest.current(checkout);
      if (!paymentSettled(checkout) && Date.now() - startedAt < LIMIT_MS) timer = setTimeout(check, POLL_MS);
    };
    if (immediate) void check();
    else timer = setTimeout(check, POLL_MS);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [invoiceId, immediate]);
}

/** Номер ждущего счёта: банк возвращает в новой вкладке и не всегда с номером в адресе. */
export function rememberCheckout(invoiceId: number): void {
  try {
    window.localStorage.setItem(STORED, JSON.stringify({ invoiceId, at: Date.now() }));
  } catch {
    // Хранилище недоступно: остаётся номер из адреса возврата.
  }
}

export function forgetCheckout(): void {
  try {
    window.localStorage.removeItem(STORED);
  } catch {
    // нечего забывать
  }
}

function storedCheckout(): number | null {
  try {
    const value = JSON.parse(window.localStorage.getItem(STORED) ?? 'null') as { invoiceId?: unknown; at?: unknown } | null;
    const fresh = value && typeof value.at === 'number' && Date.now() - value.at < STORED_TTL_MS;
    return fresh && Number.isSafeInteger(value.invoiceId) ? (value.invoiceId as number) : null;
  } catch {
    return null;
  }
}

export interface PaymentReturnTarget {
  readonly invoiceId: number;
  /** Адрес возврата без подписи — Робокасса отправляет так после отказа или отмены. */
  readonly declined: boolean;
}

export function returnTarget(search: string): PaymentReturnTarget | null {
  const params = new URLSearchParams(search);
  const raw = params.get('InvId') ?? params.get('InvID');
  if (raw && /^\d{1,9}$/u.test(raw)) {
    return { invoiceId: Number(raw), declined: !params.has('SignatureValue') };
  }
  const stored = storedCheckout();
  return stored === null ? null : { invoiceId: stored, declined: false };
}

export function useReturnedPayment(search: string, onPaid: () => void) {
  const [target] = useState(() => returnTarget(search));
  const [checkout, setCheckout] = useState<CandidateCheckout | null>(null);
  usePaymentWatch(
    target?.invoiceId ?? null,
    (next) => {
      setCheckout(next);
      if (!paymentSettled(next)) return;
      forgetCheckout();
      if (next.status === 'paid') onPaid();
    },
    true,
  );
  return { target, checkout };
}
