import { useCallback, useEffect, useRef, useState } from 'react';
import { checkLetterFacts } from '../../vacancies/vacancyLetterApi';

/** Кандидат перестал печатать: сверяется готовая правка, а не каждая буква. */
export const CHECK_DELAY_MS = 1_500;

export interface LetterFacts {
  /** Фразы показанного текста, которых нет в профиле. */
  readonly phrases: readonly string[];
  /** «Оставить как есть»: об этих фразах больше не говорим. */
  readonly keep: () => void;
  /** Поле письма: пока его не видно, сверять нечего. */
  readonly field: (element: HTMLElement | null) => void;
}

function useSeen(): readonly [boolean, (element: HTMLElement | null) => void] {
  const [seen, setSeen] = useState(false);
  const observer = useRef<IntersectionObserver | null>(null);
  const field = useCallback((element: HTMLElement | null) => {
    observer.current?.disconnect();
    observer.current = null;
    if (!element) return;
    if (typeof IntersectionObserver === 'undefined') {
      setSeen(true);
      return;
    }
    observer.current = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      setSeen(true);
      observer.current?.disconnect();
    });
    observer.current.observe(element);
  }, []);
  return [seen, field];
}

const NONE: readonly string[] = [];

/**
 * B1012: показанное письмо сверяется с профилем. Каждая редакция — один раз, ответ виден только у
 * своего текста. Сверка не вышла — экран остаётся как был, одобрение её не ждёт.
 */
export function useLetterFacts(text: string, enabled: boolean): LetterFacts {
  const body = text.trim();
  const [seen, field] = useSeen();
  const [found, setFound] = useState<ReadonlyMap<string, readonly string[]>>(new Map());
  const [kept, setKept] = useState<ReadonlySet<string>>(new Set());
  const asked = useRef(new Set<string>());

  useEffect(() => {
    if (!enabled || !seen || !body || asked.current.has(body)) return undefined;
    const timer = setTimeout(() => {
      asked.current.add(body);
      void checkLetterFacts(body).then(
        (missing) => setFound((previous) => new Map(previous).set(body, missing)),
        () => undefined,
      );
    }, CHECK_DELAY_MS);
    return () => clearTimeout(timer);
  }, [body, enabled, seen]);

  const phrases = enabled ? (found.get(body) ?? NONE).filter((phrase) => !kept.has(phrase)) : NONE;
  const keep = () => setKept(new Set([...kept, ...phrases]));
  return { phrases, keep, field };
}
