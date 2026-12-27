import { describe, expect, it } from 'vitest';
import { createClosureProbe } from './closurePages';
import { judgeLinkOutcome } from './linkLivenessProbe';

/** Ответы сняты с площадок 23.12, тела обрезаны до значимого. */
const moved = (location: string) => () =>
  new Response(
    `<html><head><title>Object moved</title></head><body>
<h2>Object moved to <a href="${location}">here</a>.</h2>
</body></html>`,
    { status: 302, headers: { location, 'content-type': 'text/html; charset=utf-8' } },
  );

const html =
  (body: string, status = 200) =>
  () =>
    new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8' } });

const collection =
  (items: unknown[], status = 200) =>
  () =>
    new Response(
      JSON.stringify({ items, count: items.length, hasMore: false, limit: 499, offset: 0 }),
      { status, headers: { 'content-type': 'application/vnd.oracle.adf.resourcecollection+json' } },
    );

const captcha = html('<html><head><title>Just a moment...</title></head><body></body></html>');

const timeout = () => {
  throw new Error('The operation was aborted due to timeout');
};

function judge(url: string, answers: Readonly<Record<string, () => Response>>) {
  const asked: string[] = [];
  const probe = createClosureProbe({
    fetchImpl: (async (input: Parameters<typeof fetch>[0]) => {
      const address = String(input);
      asked.push(address);
      const answer = Object.entries(answers).find(([part]) => address.includes(part));
      if (!answer) throw new Error(`неожиданный адрес ${address}`);
      return answer[1]();
    }) as typeof fetch,
    pause: async () => void asked.push('пауза'),
  });
  return probe(url).then((outcome) => ({
    verdict: judgeLinkOutcome(outcome, url).verdict,
    asked,
  }));
}

describe('B891: Paylocity — снятая ведёт на свою страницу «не найдено»', () => {
  const url = 'https://recruiting.paylocity.com/Recruiting/Jobs/Details/4601628';

  it('закрыта', async () => {
    const answers = { '/Details/': moved('/Recruiting/Jobs/JobNotFound') };
    expect((await judge(url, answers)).verdict).toBe('gone');
  });

  it('открыта', async () => {
    const answers = { '/Details/': html('<title>Production Supervisor</title>') };
    expect((await judge(url, answers)).verdict).toBe('open');
  });

  it.each([
    ['переход в другое место', moved('/Recruiting/Jobs/Login')],
    ['«не найдено» на чужом хосте', moved('https://example.com/Recruiting/Jobs/JobNotFound')],
    ['429', html('', 429)],
    ['500', html('', 500)],
    ['капча', captcha],
    ['пустая страница', html('')],
    ['таймаут', timeout],
  ])('непонятно (%s) — не закрывается', async (_name, answer) => {
    expect((await judge(url, { '/Details/': answer })).verdict).not.toBe('gone');
  });
});

describe('B891: HireClick — снятая ведёт на общий список', () => {
  const url = 'https://commaction.hireclick.com/jb/ryde-dispatcher-scheduler/view/274002';

  it.each(['/jobboard', 'https://commaction.hireclick.com/jobboard/'])(
    'закрыта: переход на %s',
    async (location) => {
      expect((await judge(url, { '/view/': moved(location) })).verdict).toBe('gone');
    },
  );

  it('открыта', async () => {
    const answers = { '/view/': html('<div class="opening-details">Teacher Aide</div>') };
    expect((await judge(url, answers)).verdict).toBe('open');
  });

  it.each([
    ['переход на вход', moved('/login')],
    ['список чужого арендатора', moved('https://other.hireclick.com/jobboard/')],
    ['503', html('', 503)],
    ['капча', captcha],
    ['таймаут', timeout],
  ])('непонятно (%s) — не закрывается', async (_name, answer) => {
    expect((await judge(url, { '/view/': answer })).verdict).not.toBe('gone');
  });
});

describe('B891: Oracle — страница всегда 200, отвечает служба объявления', () => {
  const url =
    'https://etyy.fa.ap2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1/job/11913';
  const DETAIL = 'recruitingCEJobRequisitionDetails';
  const LIST = 'recruitingCEJobRequisitions?';
  const alive = collection([{ SearchId: 1, requisitionList: [{ Id: '11880' }] }]);
  const shut = collection([]);
  const ASKED = 'Id=%2211913%22';
  const CONTROL = 'Id=%2211880%22';
  const found = collection([{ Id: '11880' }]);

  const rest = 'https://etyy.fa.ap2.oraclecloud.com/hcmRestApi/resources/latest';
  const detailOf = (id: string) =>
    `${rest}/recruitingCEJobRequisitionDetails?expand=all&onlyData=true&finder=ById;Id=%22${id}%22,siteNumber=CX_1`;

  it('закрыта: объявления нет, а вакансию из списка та же служба находит', async () => {
    const answers = { [ASKED]: shut, [CONTROL]: found, [LIST]: alive };

    const { verdict, asked } = await judge(url, answers);

    expect(verdict).toBe('gone');
    expect(asked).toEqual([
      detailOf('11913'),
      'пауза',
      `${rest}/recruitingCEJobRequisitions?onlyData=true&expand=requisitionList&finder=findReqs;siteNumber=CX_1,limit=1`,
      'пауза',
      detailOf('11880'),
    ]);
  });

  it.each([
    ['отдаёт пусто и на неё', shut],
    ['отвечает 500', html('', 500)],
    ['отвечает капчей', captcha],
  ])('служба объявления на вакансию из списка %s — не закрывается', async (_name, control) => {
    const answers = { [ASKED]: shut, [CONTROL]: control, [LIST]: alive };

    expect((await judge(url, answers)).verdict).toBe('unknown');
  });

  it('объявление без даты публикации — неизвестно, открытой не называется', async () => {
    const bare = collection([{ Id: '11913', Title: 'Intern, Electrical' }]);

    expect((await judge(url, { [DETAIL]: bare })).verdict).toBe('unknown');
  });

  it('открыта: служба вернула объявление, второго запроса нет', async () => {
    const posted = { ExternalPostedStartDate: '2026-12-01T00:00:00+00:00' };
    const open = collection([{ Id: '11913', Title: 'Intern, Electrical', ...posted }]);

    const { verdict, asked } = await judge(url, { [DETAIL]: open });

    expect(verdict).toBe('open');
    expect(asked).toHaveLength(1);
  });

  it.each([
    ['площадка не показывает ни одной', shut, collection([{ requisitionList: [] }])],
    ['список не ответил', shut, html('', 500)],
    ['500', html('', 500), alive],
    ['404 самой службы', html('', 404), alive],
    ['410 самой службы', html('', 410), alive],
    ['капча', captcha, alive],
    ['пустое тело', html(''), alive],
    ['ответ без списка', () => new Response('{}'), alive],
    ['список обрезан', () => new Response('{"items":[],"count":0,"hasMore":true}'), alive],
    ['таймаут', timeout, alive],
  ])('непонятно (%s) — не закрывается', async (_name, detail, list) => {
    const { verdict } = await judge(url, { [DETAIL]: detail, [LIST]: list });

    expect(verdict).toBe('unknown');
  });
});

describe('B891: остальные площадки — как раньше', () => {
  it('Taleo рисует страницу скриптом: не закрывается', async () => {
    const url = 'https://ieee.taleo.net/careersection/2/jobdetail.ftl?job=260404&lang=en';
    const answers = { taleo: html('<title>IEEE - Careers</title>') };

    expect((await judge(url, answers)).verdict).toBe('open');
  });

  it('404 страницы по-прежнему закрывает', async () => {
    const url = 'https://lotusden.bamboohr.com/careers/24';

    expect((await judge(url, { bamboohr: html('', 404) })).verdict).toBe('gone');
  });
});
