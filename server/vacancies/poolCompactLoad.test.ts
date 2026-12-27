import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createPoolCompactLoad, startSiteProbe } from './poolCompactLoad';

const MINUTE = 60_000;

function world() {
  const state: { now: number; age: number | undefined } = { now: 1_000_000, age: 0 };
  const memory = { rssMb: 1_700, heapUsedMb: 700, outsideHeapMb: 900, availableMb: 3_500 };
  const read: { fails: boolean } = { fails: false };
  const load = createPoolCompactLoad({
    intakeAgeSec: () => state.age,
    memory: () => (read.fails ? undefined : { ...memory }),
    now: () => state.now,
  });
  /** Минута проб по пять секунд. */
  const probe = (...ms: number[]) => {
    for (const value of ms) {
      state.now += 5_000;
      load.noteSite(value, 1);
    }
  };
  return { state, memory, read, load, probe, fast: () => probe(...Array<number>(12).fill(5)) };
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
    const at = (availableMb: number) => {
      memory.availableMb = availableMb;
      return load.waiting();
    };
    expect(at(1_024)).toBeUndefined();
    expect(at(1_023)).toBe('memory');
    expect(at(1_400)).toBe('memory');
    expect(at(1_537)).toBeUndefined();
  });

  it('память не прочиталась — ждёт, а прочиталась и её хватает — продолжает', () => {
    const { read, load, fast } = world();
    fast();
    read.fails = true;
    expect(load.waiting()).toBe('memory');
    read.fails = false;
    expect(load.waiting()).toBeUndefined();
  });

  it('выкатка 25.12: стоит, пока отвечают два слота, хотя свободно больше 1 ГБ', () => {
    const { memory, load, fast } = world();
    fast();
    // Всего 7 918 МБ, слоты 1 751 и 1 617; прочее и ядро — около 1,1 ГБ по снимку OOM.
    const availableMb = (rssMb: number) => 7_918 - 1_751 - 1_617 - 1_100 - rssMb;
    const at = (rssMb: number, slots: number) => {
      Object.assign(memory, { rssMb, availableMb: availableMb(rssMb) });
      load.noteSite(5, slots);
      return load.waiting();
    };
    expect(availableMb(2_267)).toBeGreaterThan(1_024);
    expect(at(2_267, 1)).toBeUndefined();
    expect(at(2_267, 2)).toBe('deploy');
    expect(at(2_965, 2)).toBe('memory');
    expect(at(1_700, 2)).toBe('deploy');
    // Одна-две пробы без второго слота паузу не снимают.
    expect(at(1_700, 1)).toBe('deploy');
    expect(at(1_700, 1)).toBe('deploy');
    expect(at(1_700, 1)).toBeUndefined();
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
  const first = async (ports: readonly number[]): Promise<[ms: number, slots: number]> => {
    const note = vi.fn();
    stops.push(startSiteProbe(note, vi.fn(), { ports, everyMs: 50 }));
    await vi.waitFor(() => expect(note).toHaveBeenCalled(), 10_000);
    return note.mock.calls[0] as [number, number];
  };

  it('спящий слот не считается, берётся ответ живого', async () => {
    const [ms, slots] = await first([await slot(0), await closedPort()]);
    expect(ms).toBeLessThan(3_000);
    expect(slots).toBe(1);
  });

  it('из двух живых слотов берётся медленный', async () => {
    const [ms, slots] = await first([await slot(0), await slot(300)]);
    expect(ms).toBeGreaterThanOrEqual(290);
    expect(slots).toBe(2);
  });

  it('зависший слот считается работающим', async () => {
    expect(await first([await slot(0), await slot(10_000)])).toEqual([3_000, 2]);
  });

  it('не отвечает ни один или отвечает ошибкой — это медленный сайт', async () => {
    expect(await first([await closedPort()])).toEqual([3_000, 0]);
    expect(await first([await slot(0, 500)])).toEqual([3_000, 1]);
  });
});
