import { useEffect, useState } from 'react';
import type { ShownResume } from './useShownResume';

/** Дольше кандидат главную кнопку не ждёт: сверка резюме идёт дальше, а отклик открыт. */
export const RESUME_WAIT_MS = 10_000;

/** B955: годится ли одобренное резюме, ещё неизвестно — место под его кнопку держим. */
export function useResumeWait(gate: ShownResume['gate']): boolean {
  const checking = gate === 'checking';
  const [late, setLate] = useState(false);
  useEffect(() => {
    if (!checking) return undefined;
    const timer = setTimeout(() => setLate(true), RESUME_WAIT_MS);
    return () => {
      clearTimeout(timer);
      setLate(false);
    };
  }, [checking]);
  return checking && !late;
}
