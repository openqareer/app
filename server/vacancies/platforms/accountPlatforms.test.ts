import { describe, expect, it } from 'vitest';
import { knownAtsAddress } from '../../../shared/atsForm';
import { applyAddress } from '../../domain/applyTarget/applyAddress';
import { createHttpLinkProbe, judgeLinkOutcome } from '../linkLivenessProbe';

const SARAMIN = 'https://www.saramin.co.kr/zf_user/jobs/relay/view?rec_idx=123';
const CATHO = 'https://www.catho.com.br/vagas/analista/123/';
const JOBKOREA = 'https://www.jobkorea.co.kr/Recruit/GI_Read/123';

async function judge(url: string, status: number, body = '', location?: string) {
  const asked: { url: string; referer: string | null }[] = [];
  const probe = createHttpLinkProbe({
    fetchImpl: (async (input: RequestInfo | URL, init?: RequestInit) => {
      asked.push({ url: String(input), referer: new Headers(init?.headers).get('referer') });
      return new Response(status >= 300 && status < 400 ? null : body, {
        status,
        headers: { 'content-type': 'text/html', ...(location ? { location } : {}) },
      });
    }) as typeof fetch,
  });
  return { verdict: judgeLinkOutcome(await probe(url), url).verdict, asked };
}

describe('площадки с откликом через свой аккаунт', () => {
  it.each([SARAMIN, CATHO, JOBKOREA])(
    'автоотклик не берёт, ссылка ведёт на вакансию: %s',
    (url) => {
      expect(knownAtsAddress(url)).toBeFalsy();
      expect(applyAddress(url)).toMatchObject({ channel: 'board', url, formUrl: url });
    },
  );
});

describe('закрытие по карточке', () => {
  it('Saramin: погашенный отклик — снята, карточка спрашивается с Referer', async () => {
    const closed = await judge(SARAMIN, 200, '<button class="sri_btn_expired">');
    expect(closed.verdict).toBe('gone');
    expect(closed.asked).toEqual([
      {
        url: 'https://www.saramin.co.kr/zf_user/jobs/relay/view-ajax?rec_idx=123&rec_seq=0',
        referer: 'https://www.saramin.co.kr/zf_user/jobs/list/job-category',
      },
    ]);
    expect((await judge(SARAMIN, 200, '<button class="btn_apply">')).verdict).toBe('open');
  });

  it('Saramin: 404 и отказ ничего не снимают', async () => {
    for (const status of [404, 403, 429, 500])
      expect((await judge(SARAMIN, status)).verdict).toBe('unknown');
  });

  it('Catho: переход на список — снята; 403 — неизвестно', async () => {
    expect((await judge(CATHO, 301, '', '/vagas/analista/')).verdict).toBe('gone');
    expect((await judge(CATHO, 403)).verdict).toBe('unknown');
  });

  it.each([
    '/vagas/analista-senior/123/',
    'https://seguro.catho.com.br/signin/',
    '/login/?redirect=/vagas/analista/123/',
    '/captcha/',
    '/',
  ])('Catho: переход на %s — не закрытие', async (location) => {
    expect((await judge(CATHO, 302, '', location)).verdict).not.toBe('gone');
  });

  it('JobKorea: 404 — снята; надпись о закрытии, прошедший срок и отказ — нет', async () => {
    const past = `<script type="application/ld+json">${JSON.stringify({
      '@type': 'JobPosting',
      validThrough: '2020-01-01',
    })}</script>`;
    const closed = `<title>Вакансия</title>${' '.repeat(200_000)}<p>마감되었습니다.</p>`;
    expect((await judge(JOBKOREA, 404)).verdict).toBe('gone');
    expect((await judge(JOBKOREA, 200, closed)).verdict).toBe('unknown');
    expect((await judge(JOBKOREA, 200, past)).verdict).toBe('open');
    expect((await judge(JOBKOREA, 403)).verdict).toBe('unknown');
  });
});
