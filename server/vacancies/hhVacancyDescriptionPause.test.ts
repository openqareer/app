import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createHhTextPauseStore, type HhTextPauseState } from './hhTextPause';
import { HhVacancyDescriptionLoader, type HhRefusalShape } from './hhVacancyDescription';

const CARD = '<main><div data-qa="vacancy-description"><p>Полное описание</p></div></main>';
const CAPTCHA = '<html>showcaptcha</html>';
const MINUTE = 60_000;

/** Одна «база» на несколько загрузчиков: перезапуск процесса — новый загрузчик. */
function world() {
  let now = 0;
  let saved: HhTextPauseState | undefined;
  let answer = { status: 200, body: CAPTCHA };
  let requests = 0;
  let next = 0;
  const shapes: HhRefusalShape[] = [];
  const start = () =>
    new HhVacancyDescriptionLoader({
      transport: async () => {
        requests += 1;
        return answer;
      },
      sleep: async (ms) => {
        now += ms;
      },
      now: () => now,
      failedCacheJitterMs: 0,
      pause: { load: () => saved, save: (state) => (saved = state) },
      onRefusal: (shape) => shapes.push(shape),
    });
  return {
    start,
    shapes,
    load: (loader: HhVacancyDescriptionLoader) => loader.load(`https://hh.ru/vacancy/${++next}`),
    answer: (status: number, body: string) => (answer = { status, body }),
    requests: () => requests,
    pauseMs: () => (saved?.until ?? 0) - now,
    waitOut: () => (now = saved?.until ?? now),
  };
}

describe('B901: пауза после отказа hh переживает перезапуск', () => {
  it('новый загрузчик не делает запрос, пока пауза не кончилась', async () => {
    const hh = world();
    await hh.load(hh.start());
    expect(await hh.load(hh.start())).toMatchObject({ blocked: 'backoff' });
    expect(hh.requests()).toBe(1);
  });

  it('счётчик отказов тоже переживает перезапуск, пауза растёт дальше', async () => {
    const hh = world();
    await hh.load(hh.start());
    expect(hh.pauseMs()).toBe(MINUTE);
    hh.waitOut();
    await hh.load(hh.start());
    expect(hh.pauseMs()).toBe(2 * MINUTE);
  });

  it('ответы с капчей подряд поднимают паузу до двух часов', async () => {
    const hh = world();
    const loader = hh.start();
    for (let tick = 0; tick < 10; tick += 1) {
      await hh.load(loader);
      if (tick < 9) hh.waitOut();
    }
    expect(hh.pauseMs()).toBe(120 * MINUTE);
  });

  it('отказ без капчи ждёт не дольше пятнадцати минут', async () => {
    const hh = world();
    hh.answer(429, '');
    const loader = hh.start();
    for (let tick = 0; tick < 10; tick += 1) {
      await hh.load(loader);
      if (tick < 9) hh.waitOut();
    }
    expect(hh.pauseMs()).toBe(15 * MINUTE);
  });

  it('первый удачный ответ сбрасывает счётчик', async () => {
    const hh = world();
    const loader = hh.start();
    await hh.load(loader);
    hh.waitOut();
    await hh.load(loader);
    hh.waitOut();
    hh.answer(200, CARD);
    await hh.load(loader);
    hh.answer(200, CAPTCHA);
    await hh.load(hh.start());
    expect(hh.pauseMs()).toBe(MINUTE);
  });

  it('журнал называет капчу отдельной причиной', async () => {
    const hh = world();
    await hh.load(hh.start());
    hh.waitOut();
    hh.answer(429, '');
    await hh.load(hh.start());
    expect(hh.shapes.map((shape) => shape.reason)).toEqual(['captcha', 'refused']);
  });
});

describe('B901: пауза hh в базе', () => {
  const dir = mkdtempSync(join(tmpdir(), 'hh-pause-'));
  afterEach(() => rmSync(dir, { recursive: true, force: true }));

  it('записанное читает другое соединение', () => {
    const path = join(dir, 'pool.db');
    createHhTextPauseStore(path).save({ until: 5, streak: 3 });
    expect(createHhTextPauseStore(path).load()).toEqual({ until: 5, streak: 3 });
  });

  it('недоступная база не роняет чтение карточек', () => {
    const store = createHhTextPauseStore(join(dir, 'нет', 'pool.db'));
    expect(() => store.save({ until: 5, streak: 1 })).not.toThrow();
    expect(store.load()).toBeUndefined();
  });
});
