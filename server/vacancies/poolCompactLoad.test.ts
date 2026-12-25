import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPoolCompactLoad, startSiteProbe } from './poolCompactLoad';

const MINUTE = 60_000;

function world() {
  const state: { now: number; age: number | undefined } = { now: 1_000_000, age: 0 };
  const memory = { rssMb: 1_700, freeMb: 3_500 };
  const load = createPoolCompactLoad({
    intakeAgeSec: () => state.age,
    memory: () => ({ ...memory }),
    now: () => state.now,
  });
  /** Минута проб по пять секунд. */
  const probe = (...ms: number[]) => {
    for (const value of ms) {
      state.now += 5_000;
      load.noteSite(value);
    }
  };
  return { state, memory, load, probe, fast: () => probe(...Array<number>(12).fill(5)) };
}

describe('когда уплотнение уступает нагрузке (B878)', () => {
  it('проб сайта ещё нет или они устарели — ждёт', () => {
    const { state, load, fast } = world();
    expect(load.waiting()).toBe('site');
    fast();
    expect(load.waiting()).toBeUndefined();
    state.now += 2 * MINUTE;
    expect(load.waiting()).toBe('site');
  });

  it('один медленный ответ не останавливает, два за минуту — да; через минуту быстрых продолжает', () => {
    const { load, probe, fast } = world();
    fast();
    probe(900);
    expect(load.waiting()).toBeUndefined();
    probe(5, 700);
    expect(load.waiting()).toBe('site');
    fast();
    expect(load.waiting()).toBeUndefined();
  });

  it('приём отстал больше чем на 20 минут — ждёт, пока не станет меньше 10', () => {
    const { state, load, fast } = world();
    fast();
    const at = (age: number | undefined) => {
      state.age = age;
      return load.waiting();
    };
    expect(at(1_200)).toBeUndefined();
    expect(at(1_201)).toBe('intake');
    expect(at(700)).toBe('intake');
    expect(at(599)).toBeUndefined();
    expect(at(700)).toBeUndefined();
    // Буфер не прочитался: отстал ли приём, неизвестно.
    expect(at(undefined)).toBe('intake');
    expect(at(0)).toBeUndefined();
  });

  it('обслуживание заняло больше 2,5 ГБ — ждёт, пока не станет меньше 2,2', () => {
    const { memory, load, fast } = world();
    fast();
    const at = (rssMb: number) => {
      memory.rssMb = rssMb;
      return load.waiting();
    };
    expect(at(2_500)).toBeUndefined();
    expect(at(2_501)).toBe('memory');
    expect(at(2_300)).toBe('memory');
    expect(at(2_199)).toBeUndefined();
  });

  it('на сервере свободно меньше 1 ГБ — ждёт, пока не станет больше 1,5', () => {
    const { memory, load, fast } = world();
    fast();
    const at = (freeMb: number) => {
      memory.freeMb = freeMb;
      return load.waiting();
    };
    expect(at(1_024)).toBeUndefined();
    expect(at(1_023)).toBe('memory');
    expect(at(1_400)).toBe('memory');
    expect(at(1_537)).toBeUndefined();
  });

  it('стоянки заняли больше 60 % пяти минут — ждёт, пока доля не станет ниже 40 %', () => {
    const { state, load, fast } = world();
    load.noteStall(100_000);
    state.now += 2 * MINUTE;
    load.noteStall(90_000);
    fast();
    expect(load.waiting()).toBe('stalls');
    state.now += 2.5 * MINUTE;
    fast();
    expect(load.waiting()).toBeUndefined();
  });
});

describe('проба сайта (B878)', () => {
  const servers: Server[] = [];
  const stops: (() => void)[] = [];
  afterEach(() => {
    for (const stop of stops.splice(0)) stop();
    for (const server of servers.splice(0)) server.close();
  });
  const slot = async (delayMs: number, status = 200): Promise<number> => {
    const server = createServer((_request, response) => {
      setTimeout(() => response.writeHead(status).end('sha'), delayMs);
    });
    servers.push(server);
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    return (server.address() as AddressInfo).port;
  };
  const closedPort = async (): Promise<number> => {
    const port = await slot(0);
    await new Promise((resolve) => servers.pop()!.close(resolve));
    return port;
  };
  const first = async (ports: readonly number[]): Promise<number> => {
    const note = vi.fn();
    stops.push(startSiteProbe(note, vi.fn(), { ports, everyMs: 50 }));
    await vi.waitFor(() => expect(note).toHaveBeenCalled(), 10_000);
    return note.mock.calls[0]![0] as number;
  };

  it('спящий слот не считается, берётся ответ живого', async () => {
    const ms = await first([await slot(0), await closedPort()]);
    expect(ms).toBeLessThan(3_000);
  });

  it('из двух живых слотов берётся медленный', async () => {
    expect(await first([await slot(0), await slot(300)])).toBeGreaterThanOrEqual(290);
  });

  it('не отвечает ни один или отвечает ошибкой — это медленный сайт', async () => {
    expect(await first([await closedPort()])).toBe(3_000);
    expect(await first([await slot(0, 500)])).toBe(3_000);
  });
});
