import { describe, expect, it, vi } from 'vitest';
import { createHttpLinkProbe, judgeLinkOutcome } from './linkLivenessProbe';

const URL_SF = 'https://jobs.example.com/job/Manila-Agent/1345432300/';

const page = (block: string, padding = 0) =>
  `<html><head><title>Agent Job Details | Example</title></head><body>${' '.repeat(padding)}
   <div class="jobTitle"> </div> ${block} </body></html>`;

const FILLED = `<div class="job">
  <p><strong>Sorry, this position has been filled.</strong></p>
</div>`;

async function verdict(url: string, respond: () => Response) {
  const fetchImpl = vi.fn(async (_input: string | URL | Request, init?: RequestInit) =>
    init?.method === 'HEAD' ? new Response(null, { status: 200 }) : respond(),
  );
  const probe = createHttpLinkProbe({ fetchImpl: fetchImpl as typeof fetch });
  return judgeLinkOutcome(await probe(url), url).verdict;
}

const html = (body: string) => () =>
  new Response(body, { status: 200, headers: { 'content-type': 'text/html' } });

describe('B911: закрытая вакансия SuccessFactors', () => {
  it('«Sorry, this position has been filled» вместо описания — снята', async () => {
    expect(await verdict(URL_SF, html(page(FILLED)))).toBe('gone');
    expect(
      await verdict(
        URL_SF,
        html(
          page(
            '<div class="job"><p>We are sorry, this opportunity is no longer available.</p></div>',
          ),
        ),
      ),
    ).toBe('gone');
  });

  it('надпись дальше первых 64 КБ тоже читается', async () => {
    expect(await verdict(URL_SF, html(page(FILLED, 90_000)))).toBe('gone');
  });

  it('те же слова внутри описания открытой вакансии ничего не значат', async () => {
    const live = `<div class="job"><span class="jobdescription">
      <p><strong>Sorry, this position has been filled.</strong></p>
      <p>Join us: this opportunity is no longer available to agencies.</p></span></div>`;
    const first = `<div class="job"><p>Sorry, this position has been filled.</p>
      <p>But we are still hiring agents.</p></div>`;
    expect(await verdict(URL_SF, html(page(live)))).toBe('open');
    expect(await verdict(URL_SF, html(page(first)))).toBe('open');
  });

  it('переход на то же название под другим номером не снимает', async () => {
    const moved = () =>
      new Response(null, {
        status: 302,
        headers: { location: 'https://jobs.example.com/job/Manila-Agent/6249-en_US/' },
      });
    expect(await verdict(URL_SF, moved)).not.toBe('gone');
  });

  it('403, 429 и обрыв — неясно', async () => {
    for (const status of [403, 429]) {
      expect(await verdict(URL_SF, () => new Response(null, { status }))).toBe('unknown');
    }
    expect(
      await verdict(URL_SF, () => {
        throw new Error('timeout');
      }),
    ).toBe('unknown');
  });
});
