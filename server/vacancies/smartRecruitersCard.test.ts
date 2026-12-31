import { describe, expect, it, vi } from 'vitest';
import { createHttpLinkProbe, judgeLinkOutcome } from './linkLivenessProbe';

const PAGE = 'https://jobs.smartrecruiters.com/DeliveryHero/744000166930499-sales-agent';
const API = 'https://api.smartrecruiters.com/v1/companies/DeliveryHero/postings/744000166930499';

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });

async function verdictFor(response: () => Response) {
  const fetchImpl = vi.fn(async (_input: unknown) => response());
  const probe = createHttpLinkProbe({ fetchImpl: fetchImpl as unknown as typeof fetch });
  const outcome = await probe(PAGE);
  return {
    verdict: judgeLinkOutcome(outcome, PAGE).verdict,
    asked: fetchImpl.mock.calls.map(([input]) => String(input)),
  };
}

const posting = (active: boolean, number = '744000166930499') => ({
  active,
  postingUrl: `https://jobs.smartrecruiters.com/DeliveryHero/${number}-sales-agent`,
});

describe('B911: SmartRecruiters спрашивается через открытый API, а не страницей', () => {
  it('active=false — вакансии нет; страница не открывается', async () => {
    const result = await verdictFor(() => json(200, posting(false)));
    expect(result).toEqual({ verdict: 'gone', asked: [API] });
  });

  it('active=true с тем же номером — открыта', async () => {
    expect((await verdictFor(() => json(200, posting(true)))).verdict).toBe('open');
  });

  it('404 RESOURCE_NOT_FOUND — вакансии нет', async () => {
    const result = await verdictFor(() => json(404, { code: 'RESOURCE_NOT_FOUND' }));
    expect(result.verdict).toBe('gone');
  });

  it('API отдаёт объявление с другим номером (переопубликовано) — не решаем', async () => {
    const result = await verdictFor(() => json(200, posting(true, '744000169384898')));
    expect(result.verdict).toBe('unknown');
  });

  it.each([
    ['чужая компания', 400, { code: 'ILLEGAL_ARGUMENT' }],
    ['отказ', 403, {}],
    ['лимит', 429, {}],
    ['404 без кода API', 404, {}],
    ['200 без поля active', 200, {}],
    ['сбой', 503, {}],
  ])('%s — неизвестно', async (_name, status, body) => {
    expect((await verdictFor(() => json(status, body))).verdict).toBe('unknown');
  });

  it('не JSON — неизвестно', async () => {
    const result = await verdictFor(() => new Response('<html>', { status: 200 }));
    expect(result.verdict).toBe('unknown');
  });

  it.each([
    'https://jobs.smartrecruiters.com/DeliveryHero/sales-agent',
    'https://jobs.smartrecruiters.com/oneclick-ui/company/DeliveryHero/publication/abc',
    'http://careers.smartrecruiters.com/DeliveryHero',
    'https://smrtr.smartrecruiters.com/x',
  ])('%s: адрес без номера — неизвестно, страница не открывается', async (url) => {
    const fetchImpl = vi.fn(async () => json(200, posting(false)));
    const probe = createHttpLinkProbe({ fetchImpl: fetchImpl as unknown as typeof fetch });
    const outcome = await probe(url);
    expect(judgeLinkOutcome(outcome, url).verdict).toBe('unknown');
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
