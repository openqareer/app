import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { asksToWait, createDetailFetch } from '../detailFetch';
import { createHttpLinkProbe, judgeLinkOutcome } from '../linkLivenessProbe';
import { fetchPaycomBoard } from '../paycomBoardFetch';
import { isPaycomRefusal } from './paycomRefusal';

const REFUSAL = `<html><head><title>An Error has Occurred</title></head><body>
<h1>Access is not authorized from your current location</h1></body></html>`;
const OPEN = readFileSync(new URL('../fixtures/fullText/paycom-card.html', import.meta.url), 'utf8');
const URL_ =
  'https://www.paycomonline.net/v4/ats/web.php/portal/dca055f4210b7923b2d4a5e0e90a34ed/jobs/299362';

const answer = (body: string, status = 200) =>
  vi.fn(async (_url: unknown, init?: RequestInit) =>
    Promise.resolve(
      new Response(init?.method === 'HEAD' ? null : body, {
        status,
        headers: { 'content-type': 'text/html' },
      }),
    ),
  );

describe('отказ Paycom по месту запроса (B911)', () => {
  it('узнаётся по странице отказа и не путается с карточкой', () => {
    expect(isPaycomRefusal(REFUSAL)).toBe(true);
    expect(isPaycomRefusal(OPEN)).toBe(false);
  });

  it('чтение карточки просит паузу вместо «текста нет»', async () => {
    vi.stubGlobal('fetch', answer(REFUSAL));
    try {
      const response = await createDetailFetch()(URL_, 'html');
      expect(response).toEqual({ status: 403 });
      expect(asksToWait(response, true)).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('чтение списка доски падает отказом, а не выглядит пустой доской', async () => {
    const fetchImpl = answer(REFUSAL) as unknown as typeof fetch;
    await expect(fetchPaycomBoard('abc', fetchImpl)).rejects.toThrow(
      'vacancy_source_unreachable: 403',
    );
  });

  it.each([
    ['отказ', REFUSAL, 200, 'unknown'],
    ['открытая', OPEN, 200, 'open'],
    ['закрытая', '', 404, 'gone'],
    ['без разметки вакансии', '<title>Accounting Associate</title>', 200, 'unknown'],
  ])('проверка ссылки: %s', async (_name, body, status, verdict) => {
    const fetchImpl = answer(body, status);
    const probe = createHttpLinkProbe({ fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(judgeLinkOutcome(await probe(URL_), URL_).verdict).toBe(verdict);
    expect(fetchImpl.mock.calls[0]?.[1]?.method).toBe('GET');
  });
});
