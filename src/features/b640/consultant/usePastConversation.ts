import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { ProfilePackageView } from '../../../../shared/profilePackage';
import { fetchConversation, type ConsultantConversationDetail } from './consultantApi';
import { draftsSaved } from './packageDraftSync';
import {
  isPreparing,
  useAlive,
  useAnalysisPoll,
  useDecidePackage,
  usePackages,
  type DialogState,
} from './useDialog';

export interface PastConversationState extends Pick<DialogState, 'packages' | 'decidePackage'> {
  readonly status: 'loading' | 'failed' | 'ready';
  readonly detail: ConsultantConversationDetail | null;
  readonly retry: () => void;
}

/** Прошлый разговор: реплики и карточки правок под ними. Решение по карточке его не открывает. */
export function usePastConversation(id: string): PastConversationState {
  const [status, setStatus] = useState<PastConversationState['status']>('loading');
  const [detail, setDetail] = useState<ConsultantConversationDetail | null>(null);
  const [attempt, setAttempt] = useState(0);
  const { packages, setPackages, reading } = usePackages();
  const alive = useAlive();

  const refresh = useCallback(async () => {
    await draftsSaved();
    const putPackages = reading();
    const next = await fetchConversation(id);
    if (!alive.current) return;
    setDetail(next);
    putPackages(next.packages ?? []);
  }, [id, reading, alive]);

  useEffect(() => {
    let active = true;
    refresh()
      .then(() => active && setStatus('ready'))
      .catch(() => active && setStatus('failed'));
    return () => void (active = false);
  }, [refresh, attempt]);
  useAnalysisPoll(packages.some(isPreparing), refresh);

  const retry = useCallback(() => {
    setStatus('loading');
    setAttempt((value) => value + 1);
  }, []);
  const decidePackage = useDecidePackage(refresh, alive, setPackages, 'history');
  return { status, detail, retry, packages, decidePackage };
}

/** Над готовым пакетом видны последние строки ответа. */
export const PACKAGE_HEADROOM = 72;

export function scrollToCard(chat: HTMLElement, card: Element): void {
  const above = card.getBoundingClientRect().top - chat.getBoundingClientRect().top;
  chat.scrollTop += above - PACKAGE_HEADROOM;
}

/**
 * Разговор открывается на нерешённой карточке, с решённой — в конце. После решения лента остаётся на
 * месте: видно то, что встало вместо карточки.
 */
export function usePastCardInView(
  chat: RefObject<HTMLDivElement | null>,
  packages: readonly ProfilePackageView[],
): void {
  const opened = useRef(false);
  const states = packages.map(({ id, status }) => `${id}:${status}`).join();
  useEffect(() => {
    const node = chat.current;
    if (!node || !states) return;
    const waiting = [...node.querySelectorAll('.pk[data-pack]')].at(-1);
    const pressed = node.contains(document.activeElement) ? document.activeElement : null;
    if (!opened.current) {
      if (waiting) scrollToCard(node, waiting);
      else node.scrollTop = node.scrollHeight;
    } else if (pressed?.matches('.pk[data-pack]')) scrollToCard(node, pressed);
    else pressed?.scrollIntoView?.({ block: 'nearest' });
    opened.current = true;
  }, [chat, states]);
}
