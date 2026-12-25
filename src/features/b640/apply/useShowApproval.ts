import { useEffect, useRef, type RefObject } from 'react';
import type { ApplyStep } from './model/applyModel';

/** B955: «Проверить» из списка открывает страницу на новом резюме и его одобрении. */
export function useShowApproval(
  root: RefObject<HTMLElement | null>,
  step: ApplyStep,
  /** Новое резюме собрано и ждёт одобрения. */
  waits: boolean,
  target: { readonly block: ApplyStep; readonly position: ScrollLogicalPosition },
): void {
  const asked = useRef(step === 'resume');
  const { block, position } = target;
  useEffect(() => {
    if (!asked.current || !waits) return;
    asked.current = false;
    const shown = root.current?.querySelector(`[data-block="${block}"]`);
    shown?.scrollIntoView?.({ block: position });
  }, [root, waits, block, position]);
}
