import { noteAtsRefusal, withAtsRequest } from './atsRequestPacing';
import { atsRobotsPolicy } from './atsBoardSourceFetchers';
import {
  errorFromWire,
  wireError,
  type BoardReply,
  type BoardRequest,
  type WireError,
} from './boardFetchProtocol';

type GateMessage = Extract<BoardReply, { kind: 'gate-acquire' | 'gate-release' | 'robots' }>;

interface Outcome {
  readonly startedAt?: number;
  readonly error?: WireError;
}

interface Gate {
  finish(outcome: Outcome): void;
}

/** Один поток: его номера очередей и ответы не должны достаться следующему. */
function createGeneration(post: (message: BoardRequest) => void) {
  const gates = new Map<number, Gate>();
  let lost = false;
  const send = (message: BoardRequest): void => {
    if (!lost) post(message);
  };

  const acquire = (message: Extract<GateMessage, { kind: 'gate-acquire' }>): void => {
    const { gate, provider, robotsDelayMs } = message;
    let released = false;
    let settle: ((outcome: Outcome) => void) | undefined;
    let granted = false;
    gates.set(gate, {
      finish: (outcome) => {
        released = true;
        settle?.(outcome);
      },
    });
    const turn = (startedAt: (atMs: number) => void): Promise<void> => {
      // Поток передумал, пока ждал очереди: площадку не трогаем.
      if (released) return Promise.resolve();
      granted = true;
      send({ kind: 'gate-go', gate });
      return new Promise<void>((resolve, reject) => {
        settle = (outcome) => {
          // Поток мог начать запрос позже выдачи очереди: пауза считается от его старта.
          if (outcome.startedAt !== undefined) startedAt(outcome.startedAt);
          return outcome.error ? reject(errorFromWire(outcome.error)) : resolve();
        };
      });
    };
    void withAtsRequest(provider, turn, undefined, undefined, robotsDelayMs)
      .catch((error: unknown) => {
        if (!granted) send({ kind: 'gate-refused', gate, error: wireError(error) });
      })
      .finally(() => gates.delete(gate));
  };

  return {
    handle(message: GateMessage): void {
      if (message.kind === 'gate-acquire') return acquire(message);
      if (message.kind === 'gate-release') return gates.get(message.gate)?.finish(message);
      const { ask } = message;
      void atsRobotsPolicy(message.url).then(
        (policy) => send({ kind: 'robots-answer', ask, policy }),
        (error: unknown) => send({ kind: 'robots-failed', ask, error: wireError(error) }),
      );
    },
    /** Поток потерян: очереди освобождаются, а пауза идёт от потери — запрос мог уйти и сейчас. */
    end(): void {
      lost = true;
      for (const gate of gates.values()) gate.finish({ startedAt: Date.now() });
    },
  };
}

/**
 * B903: главная сторона темпа площадок. Поток просит очередь, запрос идёт у него, а очередь,
 * отдых после 429 и robots остаются здесь — одни на оба потока.
 */
export function createBoardGateHost(post: (message: BoardRequest) => void) {
  let current = createGeneration(post);
  return {
    handle: (message: GateMessage): void => current.handle(message),
    /** Дошло от уже снятого потока: его номера очередей чужие, но 429 площадки в силе. */
    handleLate(message: BoardReply): void {
      if (message.kind !== 'gate-release' || !message.error) return;
      noteAtsRefusal(message.provider, errorFromWire(message.error));
    },
    releaseAll(): void {
      current.end();
      current = createGeneration(post);
    },
  };
}
