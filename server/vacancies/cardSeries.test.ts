import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { readSeries, SERIES_CARDS, type CardSeries, type SeriesAnswer } from './cardSeries';
import type { WorkdayDetailResponse } from './detailFetch';
import { WorkdayDescriptionBackfill } from './workdayDescriptions';

const BOARD = 'ats-breezy-acme';
const url = (n: number) => `https://acme.breezy.hr/p/${n}`;
const page = (text: string) =>
  `<script type="application/ld+json">${JSON.stringify({ '@type': 'JobPosting', description: `<p>${text}</p>` })}</script>`;
const ok = (text: string): WorkdayDetailResponse => ({ status: 200, payload: page(text) });
const range = (count: number) => Array.from({ length: count }, (_, index) => index + 1);

describe('B886: серия карточек в потоке', () => {
  /** Часы идут только на паузах и на самих запросах. */
  async function run(
    answers: readonly (WorkdayDetailResponse | Error)[],
    options: { requestMs?: number; series?: Partial<CardSeries> } = {},
  ) {
    let clock = 0;
    const askedAt: number[] = [];
    const result = await readSeries(
      {
        sourceId: BOARD,
        urls: answers.map((_, index) => url(index + 1)),
        format: 'html',
        intervalMs: 3_000,
        jitterMs: 0,
        ...options.series,
      },
      async () => {
        askedAt.push(clock);
        clock += options.requestMs ?? 0;
        const answer = answers[askedAt.length - 1]!;
        if (answer instanceof Error) throw answer;
        return answer;
      },
      {
        now: () => clock,
        random: () => 0,
        sleep: async (ms) => void (clock += ms),
      },
    );
    return { askedAt, result };
  }

  it('спрашивает карточки по одной с паузой хоста и отдаёт готовый текст без страницы', async () => {
    const { askedAt, result } = await run([ok('First'), { status: 404 }, ok('Third')]);
    expect(askedAt).toEqual([0, 3_000, 6_000]);
    expect(result).toEqual([
      { response: { status: 200 }, text: 'First', gone: false },
      { response: { status: 404 }, text: '', gone: false },
      { response: { status: 200 }, text: 'Third', gone: false },
    ]);
  });

  it.each<[string, WorkdayDetailResponse | Error]>([
    ['429', { status: 429 }],
    ['403', { status: 403 }],
    ['проверка Cloudflare', { status: 200, challenged: true }],
    ['отказ сервера', { status: 503 }],
    ['обрыв сети', new TypeError('fetch failed')],
  ])('%s обрывает серию: следующие карточки не спрашиваются', async (_name, refusal) => {
    const { askedAt, result } = await run([ok('First'), refusal, ok('Third')]);
    expect(askedAt).toHaveLength(2);
    expect(result).toHaveLength(2);
  });

  it('страница, которую не удалось разобрать, серию не обрывает', async () => {
    const broken = Object.assign(new Error('bad json'), { name: 'SyntaxError' });
    expect((await run([broken, ok('Second')])).result).toHaveLength(2);
  });

  it('место занято не дольше 45 секунд, пауза из robots.txt соблюдается', async () => {
    const slow = await run(
      range(10).map((n) => ok(`Text ${n}`)),
      { requestMs: 5_000 },
    );
    expect(slow.askedAt.at(-1)).toBeLessThanOrEqual(45_000);
    expect(slow.askedAt.length).toBeLessThan(10);
    const delayed = await run([{ ...ok('First'), crawlDelayMs: 20_000 }, ok('Second')]);
    expect(delayed.askedAt).toEqual([0, 20_000]);
  });
});

describe('B886: серия занимает одно место', () => {
  function harness(
    cards: number,
    answer: (series: CardSeries) => readonly SeriesAnswer[],
    onLoad: () => Promise<unknown> = async () => undefined,
  ) {
    let clock = 1_000_000;
    let left: UnifiedVacancy[] = range(cards).map(
      (n) =>
        ({
          id: `${BOARD}:${n}`,
          title: `Clerk ${n}`,
          company: 'Acme',
          description: '',
          requiredSkills: [],
          url: url(n),
        }) as unknown as UnifiedVacancy,
    );
    const drop = (ids: readonly string[]) =>
      void (left = left.filter((vacancy) => !ids.includes(vacancy.id)));
    const series: CardSeries[] = [];
    const single: string[] = [];
    const writes: string[][] = [];
    const absent: string[] = [];
    const opened = new Set<string>();
    let openedAt = clock;
    const backfill = new WorkdayDescriptionBackfill({
      pool: {
        loadVacanciesWithoutFullText: async (_source, limit, exclude) => {
          await onLoad();
          return left.filter((vacancy) => !exclude.includes(vacancy.id)).slice(0, limit);
        },
        mergeSourceSlice: (_source, vacancies) => {
          writes.push(vacancies.map((vacancy) => vacancy.fullDescription ?? ''));
          drop(vacancies.map((vacancy) => vacancy.id));
        },
        markExpired: (ids) => {
          drop(ids);
          return ids.length;
        },
        textAbsent: (vacancies) => {
          absent.push(...vacancies.map((vacancy) => vacancy.id));
          drop(vacancies.map((vacancy) => vacancy.id));
        },
        sourcesWithPriority: (sinceMs = 0) => (openedAt >= sinceMs ? [...opened] : []),
      },
      sourceIds: () => [BOARD],
      now: () => clock,
      random: () => 0,
      sleep: async () => undefined,
      maxInFlight: 8,
      fetchDetail: async (asked) => {
        single.push(asked);
        return ok('Single');
      },
      fetchSeries: async (asked) => {
        series.push(asked);
        return answer(asked);
      },
    });
    const step = (afterMs = 0) => {
      clock += afterMs;
      return backfill.step();
    };
    const open = (agoMs = 0) => {
      openedAt = clock - agoMs;
      opened.add(BOARD);
    };
    return { step, series, single, writes, absent, open, left: () => left.map(({ id }) => id) };
  }
  const text = (value: string): SeriesAnswer => ({
    response: { status: 200 },
    text: value,
    gone: false,
  });

  it('до десяти карточек за раз, тексты пишутся одной короткой порцией', async () => {
    const lane = harness(20, ({ urls }) => urls.map((_, index) => text(`Text ${index + 1}`)));
    expect(await lane.step()).toMatchObject({ requested: 10, loaded: 10 });
    expect(lane.series[0]).toMatchObject({ sourceId: BOARD, format: 'html', intervalMs: 3_000 });
    expect(lane.series[0]!.urls).toHaveLength(SERIES_CARDS);
    expect(lane.writes).toHaveLength(1);
    expect(lane.single).toEqual([]);
    // Последний запрос серии только что прошёл: хост выдерживает обычную паузу.
    await lane.step(1_000);
    expect(lane.series).toHaveLength(1);
    await lane.step(2_000);
    expect(lane.series[1]!.urls).toHaveLength(10);
  });

  it('429 посреди серии: прочитанное записано, неспрошенные остались в очереди без попытки', async () => {
    const lane = harness(5, () => [
      text('One'),
      { response: { status: 429 }, text: '', gone: false },
    ]);
    expect(await lane.step()).toMatchObject({ requested: 2, loaded: 1, throttled: 1, failed: 0 });
    expect(lane.left()).toEqual([2, 3, 4, 5].map((n) => `${BOARD}:${n}`));
    await lane.step(14 * 60_000);
    expect(lane.series).toHaveLength(1);
    await lane.step(60_000);
    expect(lane.series[1]!.urls).toEqual([2, 3, 4, 5].map(url));
  });

  it('проверка Cloudflare посреди серии вакансию не снимает: хост ждёт, карточки в очереди', async () => {
    const lane = harness(3, () => [
      text('One'),
      { response: { status: 404, challenged: true }, text: '', gone: false },
    ]);
    expect(await lane.step()).toMatchObject({
      requested: 2,
      loaded: 1,
      throttled: 1,
      gone: 0,
      failedBy: { 'ats-breezy': { challenge: 1 } },
    });
    expect(lane.absent).toEqual([]);
    expect(lane.left()).toEqual([2, 3].map((n) => `${BOARD}:${n}`));
    await lane.step(60 * 60_000);
    expect(lane.series).toHaveLength(1);
  });

  it('каждая карточка получает свой исход: снята, пустая, с текстом', async () => {
    const lane = harness(3, () => [
      { response: { status: 404 }, text: '', gone: false },
      text(''),
      text('Third'),
    ]);
    expect(await lane.step()).toMatchObject({ gone: 1, failed: 1, loaded: 1 });
    expect(lane.absent).toEqual([`${BOARD}:2`]);
    expect(lane.left()).toEqual([]);
  });

  it('поток упал: попытка никому не засчитана', async () => {
    const lane = harness(3, () => {
      throw Object.assign(new Error('worker'), { name: 'WorkerExited' });
    });
    for (let attempt = 0; attempt < 5; attempt += 1)
      expect(await lane.step(60_000)).toMatchObject({ requested: 1, failed: 1 });
    expect(lane.series.at(-1)!.urls).toHaveLength(3);
  });

  it('карточка, которую открыл человек, идёт одна и не ждёт серию', async () => {
    const lane = harness(20, () => []);
    lane.open();
    expect(await lane.step()).toMatchObject({ requested: 1, loaded: 1 });
    expect(lane.single).toEqual([url(1)]);
    expect(lane.series).toEqual([]);
  });

  it('карточка из подборки, запрошенная раньше, идёт первой в серии', async () => {
    const lane = harness(20, ({ urls }) => urls.map(() => text('Text')));
    lane.open(2 * 60_000);
    expect(await lane.step()).toMatchObject({ requested: 10, loaded: 10 });
    expect(lane.series[0]!.urls[0]).toBe(url(1));
    expect(lane.single).toEqual([]);
  });

  it('карточку открыли, пока читалась очередь: порция всё равно идёт серией с паузой хоста', async () => {
    const lane = harness(
      20,
      ({ urls }) => urls.map(() => text('Text')),
      async () => {
        lane.open();
        await lane.step();
      },
    );
    expect(await lane.step()).toMatchObject({ requested: 10, loaded: 10 });
    expect(lane.series).toHaveLength(1);
    expect(lane.single).toEqual([]);
  });
});
