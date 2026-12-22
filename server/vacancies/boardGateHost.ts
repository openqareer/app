import { withAtsRequest } from './atsRequestPacing';
import { atsRobotsPolicy } from './atsBoardSourceFetchers';
import {
  errorFromWire,
  wireError,
  type BoardReply,
  type BoardRequest,
  type WireError,
} from './boardFetchProtocol';

type GateMessage = Extract<BoardReply, { kind: 'gate-acquire' | 'gate-release' | 'robots' }>;

interface Gate {
  finish(error?: WireError): void;
}

/**
 * B903: главная сторона темпа площадок. Поток просит очередь, запрос идёт у него, а очередь,
 * отдых после 429 и robots остаются здесь — одни на оба потока.
 */
export function createBoardGateHost(post: (message: BoardRequest) => void) {
  const gates = new Map<number, Gate>();

  const acquire = (message: Extract<GateMessage, { kind: 'gate-acquire' }>): void => {
    const { gate, provider, robotsDelayMs } = message;
    let released: { error?: WireError } | undefined;
    let settle: ((error?: WireError) => void) | undefined;
    let granted = false;
    gates.set(gate, {
      finish: (error) => {
        released = { ...(error ? { error } : {}) };
        settle?.(error);
      },
    });
    const turn = (): Promise<void> => {
      // Поток передумал, пока ждал очереди: площадку не трогаем.
      if (released) return Promise.resolve();
      granted = true;
      post({ kind: 'gate-go', gate });
      return new Promise<void>((resolve, reject) => {
        settle = (error) => (error ? reject(errorFromWire(error)) : resolve());
      });
    };
    void withAtsRequest(provider, turn, undefined, undefined, robotsDelayMs)
      .catch((error: unknown) => {
        if (!granted) post({ kind: 'gate-refused', gate, error: wireError(error) });
      })
      .finally(() => gates.delete(gate));
  };

  return {
    handle(message: GateMessage): void {
      if (message.kind === 'gate-acquire') return acquire(message);
      if (message.kind === 'gate-release') return gates.get(message.gate)?.finish(message.error);
      const { ask } = message;
      void atsRobotsPolicy(message.url).then(
        (policy) => post({ kind: 'robots-answer', ask, policy }),
        (error: unknown) => post({ kind: 'robots-failed', ask, error: wireError(error) }),
      );
    },
    /** Поток потерян: очереди площадок освобождаются. */
    releaseAll(): void {
      for (const gate of gates.values()) gate.finish();
    },
  };
}
