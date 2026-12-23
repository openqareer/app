import { afterEach, describe, expect, it, vi } from 'vitest';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';
import { noteAtsRefusal, withAtsRequest } from './atsRequestPacing';
import { createBoardGateHost } from './boardGateHost';
import type { BoardReply, BoardRequest } from './boardFetchProtocol';

vi.mock('../connectors/publicHost', async (original) => ({
  ...(await original<typeof import('../connectors/publicHost')>()),
  resolvesPublic: async () => true,
}));

const CRAWL_DELAY_MS = 5_000;
const MAIN_BUSY_MS = 3_000;

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const gem: VacancySourceConfig = {
  id: 'ats-gem-acme',
  name: 'Acme',
  type: 'json_api',
  enabled: true,
  targetUrl: 'https://jobs.gem.com/api/public/graphql',
  refreshIntervalMinutes: 720,
  itemsFoundTotal: 0,
  itemsActiveTotal: 0,
};

describe('B903 — темп площадки при чтении досок в потоке', () => {
  it('главный поток 3 с занят на robots: следующий запрос ждёт полную паузу', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    const sentAt: number[] = [];
    vi.stubGlobal('fetch', async () => {
      sentAt.push(Date.now());
      const jobPostings = [{ id: '1', extId: '1', title: 'Engineer' }];
      return Response.json({ data: { oatsExternalJobPostings: { jobPostings } } });
    });

    // Поток — отдельная копия модулей: у него своя переменная очереди, как в настоящем.
    vi.resetModules();
    const { createBoardWorkerSide } = await import('./boardFetchWorkerSide');
    const { fetchGemBoard } = await import('./atsBoardSourceFetchers');
    let robotsAsked = 0;
    const post = (message: BoardReply): void => {
      if (message.kind === 'robots') {
        robotsAsked += 1;
        // Второй вопрос первого запроса идёт уже после выдачи очереди.
        const waitMs = robotsAsked === 2 ? MAIN_BUSY_MS : 0;
        const policy = { verdict: 'allowed', crawlDelaySeconds: CRAWL_DELAY_MS / 1000 } as const;
        setTimeout(() => side({ kind: 'robots-answer', ask: message.ask, policy }), waitMs);
      } else if (message.kind === 'gate-acquire' || message.kind === 'gate-release') {
        host.handle(message);
      }
    };
    const side: (message: BoardRequest) => void = createBoardWorkerSide(post, (source) =>
      fetchGemBoard(source, 'acme'),
    );
    const host = createBoardGateHost((message) => side(message));

    side({ kind: 'board', id: 1, source: gem });
    // Тело ответа читается настоящими тиками: время двигается шагами.
    for (let step = 0; step < 300 && sentAt.length < 2; step += 1) {
      await vi.advanceTimersByTimeAsync(100);
      await new Promise((resolve) => setImmediate(resolve));
    }

    expect(sentAt).toHaveLength(2);
    expect(sentAt[1]! - sentAt[0]!).toBeGreaterThanOrEqual(CRAWL_DELAY_MS);
  });

  it('Retry-After на год закрывает площадку не дольше суток', async () => {
    const dayAgo = Date.now() - 24 * 60 * 60_000 - 1;
    const error = Object.assign(new Error('limited'), {
      statusCode: 429,
      headers: new Headers({ 'retry-after': String(365 * 24 * 60 * 60) }),
    });
    noteAtsRefusal('rippling', error, dayAgo);
    await expect(withAtsRequest('rippling', async () => 'open')).resolves.toBe('open');
  });
});
