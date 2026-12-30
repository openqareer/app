import { describe, expect, it, vi } from 'vitest';
import { createHttpLinkProbe, judgeLinkOutcome, probeVacancyLinks } from './linkLivenessProbe';

vi.mock('../connectors/publicHost', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../connectors/publicHost')>()),
  resolvesPublic: async () => true,
}));

/** Страница отвечает 200 на любой метод: закрытие видно только в тексте. */
async function verdict(url: string, body: string) {
  const methods: string[] = [];
  const probe = createHttpLinkProbe({
    fetchImpl: (async (_url: string, init?: RequestInit) => {
      methods.push(init?.method ?? 'GET');
      return new Response(init?.method === 'HEAD' ? null : body, {
        status: 200,
        headers: { 'content-type': 'text/html' },
      });
    }) as unknown as typeof fetch,
  });
  const outcome = await probe(url);
  return { verdict: judgeLinkOutcome(outcome, url).verdict, outcome, methods };
}

const HEAD = `<style>${'a{}'.repeat(30_000)}</style>`;

const CLOSED: ReadonlyArray<readonly [string, string, string]> = [
  [
    'Gupy, признак дальше 64 КБ',
    'https://acme.gupy.io/jobs/1',
    `${HEAD}<span class="chip">Candidaturas encerradas</span>`,
  ],
  [
    'UltiPro',
    'https://recruiting2.ultipro.com/a/JobBoard/b/OpportunityDetail?opportunityId=c',
    '<script>var o={"OpportunityIsClosed":true}</script>',
  ],
  [
    'SmartRecruiters',
    'https://jobs.smartrecruiters.com/acme/744000',
    `${HEAD}<h2 class="x">This job has expired</h2>`,
  ],
  [
    'Taleo',
    'https://acme.taleo.net/careersection/1/jobdetail.ftl?job=1',
    "<script>['The job is no longer available.','x']</script>",
  ],
  [
    'Keka',
    'https://acme.keka.com/careers/jobdetails/1',
    '<p class="font-large">The Job posting is not available anymore</p>',
  ],
  [
    'ApplicantStack',
    'https://acme.applicantstack.com/x/detail/a',
    '<div class="errormsg">This opening is closed and is no longer accepting applications</div>',
  ],
  [
    'GoHire',
    'https://jobs.gohire.io/acme/role-1/',
    '<p class="careers-job-closed-title">This job has now closed</p>',
  ],
  [
    'SuccessFactors на своём домене',
    'https://careers.acme.example/job/Town-Role/1466878333/',
    '<div class="job"><p><strong>Sorry, this position has been filled.</strong></p></div>',
  ],
  ['Deel', 'https://jobs.deel.com/acme/job-details/1', '<title>Job Not Found</title>'],
  ['Recruiterflow', 'https://recruiterflow.com/acme/jobs/1', '<title>Job not found</title>'],
];

describe('B985: закрытая страница, отвечающая 200', () => {
  it.each(CLOSED)('%s: читается страница целиком, и вакансия снята', async (_name, url, body) => {
    const result = await verdict(url, body);
    expect(result.verdict).toBe('gone');
    expect(result.methods).toEqual(['GET']);
  });

  it('Gupy: та же фраза в словаре страницы открытой вакансии не закрывает', async () => {
    const result = await verdict(
      'https://acme.gupy.io/jobs/2',
      '<h1>Role</h1><script>{"jobClosed":"Candidaturas encerradas"}</script>',
    );
    expect(result.verdict).toBe('open');
  });

  it('UltiPro: открытая вакансия названа открытой, и страница не пустая', async () => {
    const result = await verdict(
      'https://recruiting2.ultipro.com/a/JobBoard/b/OpportunityDetail?opportunityId=d',
      '<script>var o={"OpportunityIsClosed":false}</script>',
    );
    expect(result.verdict).toBe('open');
    expect(result.outcome.bare).toBeUndefined();
  });

  it('чужой сайт с той же фразой не закрывает', async () => {
    const result = await verdict(
      'https://blog.example/post/1',
      '<span>Candidaturas encerradas</span><h2>This job has expired</h2>',
    );
    expect(result.verdict).toBe('open');
  });
});

describe('B985: журнал называет, сколько путь надписи «закрыто» снял и оставил', () => {
  it('считает только площадки с надписью: снятые по ней и оставленные', async () => {
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const links = [
      { id: 'closed', url: 'https://acme.gupy.io/jobs/1' },
      { id: 'open', url: 'https://acme.gupy.io/jobs/2' },
      { id: 'other', url: 'https://boards.example/acme/3' },
    ];

    await probeVacancyLinks(links, async (url) => {
      if (url.endsWith('/1')) return { status: 200, pageSignal: 'closed' as const };
      return { status: url.endsWith('/3') ? 404 : 200 };
    });

    const lines = info.mock.calls.map(([line]) => JSON.parse(String(line)));
    expect(lines.filter((line) => line.event === 'page_removal_tally')).toEqual([
      { event: 'page_removal_tally', path: 'closed_text', via: 'link_probe', removed: 1, kept: 1 },
    ]);
    info.mockRestore();
  });
});

describe('B985: 200 без надписи о закрытии считается по площадке, раз в сутки на карточку', () => {
  it('повтор той же карточки за сутки строки не добавляет; закрытая не считается', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    const info = vi.spyOn(console, 'info').mockImplementation(() => {});
    const open = 'https://acme.gupy.io/jobs/absent-1';
    await verdict(open, '<h1>Engineer</h1>');
    await verdict(open, '<h1>Engineer</h1>');
    await verdict('https://acme.gupy.io/jobs/absent-2', '<span>Candidaturas encerradas</span>');
    await verdict('https://boards.example/jobs/absent-3', '<h1>Engineer</h1>');
    vi.setSystemTime(Date.now() + 24 * 60 * 60 * 1000);
    await verdict(open, '<h1>Engineer</h1>');

    const lines = info.mock.calls
      .map(([line]) => JSON.parse(String(line)) as { event?: string })
      .filter((line) => line.event === 'closed_text_absent');
    const line = { event: 'closed_text_absent', platform: 'gupy', url: open };
    expect(lines).toEqual([line, line]);
    info.mockRestore();
    vi.useRealTimers();
  });
});
