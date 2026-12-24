import { describe, expect, it } from 'vitest';
import { createFeedClient } from '../freehire/feedClient';
import { confirmsLiveness } from '../poolLiveness';
import { cathoPlan } from './catho';
import { cbopPlan } from './cbop';
import { memoryCursorStore } from './cursorStore';
import { jobkoreaPlan } from './jobkorea';
import { DEFAULT_LIMITS, readPortion, type PlatformPlan } from './partitionReader';
import { saraminDate, saraminPlan, saraminText } from './saramin';

const NOW = Date.parse('2026-12-24T00:00:00.000Z');
const LONG = `Start of the text. ${'Middle of the text. '.repeat(20)}End of the text.`;

function read<P, I>(plan: PlatformPlan<P, I>, routes: Record<string, unknown>) {
  const asked: { url: string; accept?: string }[] = [];
  const client = createFeedClient({
    fetchImpl: (async (input: string | URL | Request, init?: RequestInit) => {
      const url = String(input);
      asked.push({ url, accept: (init?.headers as Record<string, string>)?.Accept });
      const key = Object.keys(routes).find((part) => url.includes(part));
      if (!key) return new Response('no', { status: 404 });
      const body = routes[key];
      return new Response(typeof body === 'string' ? body : JSON.stringify(body));
    }) as typeof fetch,
    sleep: async () => {},
    retries: 0,
  });
  return {
    asked,
    result: readPortion({
      plan,
      store: memoryCursorStore(),
      client: { ...client, pause: async () => {} },
      context: { observedAt: new Date(NOW).toISOString(), sourceName: 'Test' },
      sourceId: 'src-fh-test',
      limits: DEFAULT_LIMITS,
      now: () => NOW,
    }),
  };
}

const posting = (extra: Record<string, unknown> = {}) =>
  `<script type="application/ld+json">${JSON.stringify({
    '@type': 'JobPosting',
    title: 'Engineer',
    hiringOrganization: { name: 'Acme' },
    description: 'Short summary',
    datePosted: new Date().toISOString(),
    ...extra,
  })}</script>`;

describe('CBOP', () => {
  const offer = {
    id: 'abc',
    stanowisko: 'Spawacz',
    pracodawca: 'Acme',
    zakresObowiazkow: 'Spawanie',
    wymagania: 'Uprawnienia',
    wynagrodzenie: 'od 5 110 PLN',
    email: 'hr@acme.pl',
    dataDodaniaCbop: '23.12.2026',
  };
  const list = (content: unknown[]) => ({
    payload: { ofertyPracyPage: { content, totalElements: content.length, last: true } },
  });

  it('берёт текст из строки списка и не открывает карточку', async () => {
    const hidden = { ...offer, id: 'def', pracodawca: 'Kontakt przez PUP' };
    const { asked, result } = read(cbopPlan, { wyszukiwanie: list([offer, hidden]) });
    const { vacancies } = await result;
    expect(vacancies).toHaveLength(1);
    expect(vacancies[0]?.fullDescription).toContain('Spawanie');
    expect(vacancies[0]?.fullDescription).toContain('Uprawnienia');
    expect(vacancies[0]?.applyUrl).toBe('mailto:hr@acme.pl');
    expect(asked.some((r) => r.url.includes('szczegoly/'))).toBe(false);
  });

  it('отказ вместо списка — отказ площадки, а не пустая выдача', async () => {
    const { result } = read(cbopPlan, {
      wyszukiwanie: { status: 100, msg: 'Ze względu zabezpieczeń', payload: null },
    });
    await expect(result).rejects.toThrow('vacancy_source_refused');
  });
});

describe('Saramin', () => {
  const card = (id: string) =>
    `<div id="rec-${id}" class="list_item effect"><div class="col company_nm"><a class="str_tit">Acme</a></div>` +
    `<a class="str_tit " id="rec_link_${id}" title="Engineer ${id}" href="#">x</a>` +
    `<p class="work_place">서울</p><span class="deadlines">5일 전 등록</span></div>`;
  const listing = `<div id="default_list_wrap"><span class="total_count"><em>2</em>건</span>${card('11')}${card('12')}</div>`;
  const empty = '<div id="default_list_wrap"><div class="info_empty"></div></div>';

  it('берёт тело из view-detail; объявление картинкой не берёт и заново не открывает', async () => {
    const { asked, result } = read(saraminPlan, {
      'cat_mcls=2&': listing,
      'rec_idx=11': `<div class="user_content"><p>${LONG}</p></div><script>x</script>`,
      'rec_idx=12': '<div class="user_content"><img src="a.png"></div>',
      'list/job-category': empty,
    });
    const { vacancies } = await result;
    expect(vacancies.map((v) => v.fullDescription)).toEqual([LONG]);
    expect(vacancies[0]?.url).toBe('https://www.saramin.co.kr/zf_user/jobs/relay/view?rec_idx=11');
    expect(asked.some((r) => r.url.includes('relay/view?'))).toBe(false);

    const again = read(saraminPlan, { 'cat_mcls=2&': listing, 'list/job-category': empty });
    await again.result;
    expect(again.asked.some((r) => r.url.includes('rec_idx=12'))).toBe(false);
  });

  it('сбой сети: без текста не сохраняет, в следующем обходе читает снова', async () => {
    const one = listing.replace(card('11') + card('12'), card('31'));
    const failed = read(saraminPlan, { 'cat_mcls=2&': one, 'list/job-category': empty });
    expect((await failed.result).vacancies).toEqual([]);

    const retried = read(saraminPlan, {
      'cat_mcls=2&': one,
      'rec_idx=31': `<div class="user_content"><p>${LONG}</p></div>`,
      'list/job-category': empty,
    });
    expect((await retried.result).vacancies[0]?.fullDescription).toBe(LONG);
  });

  it('перечень отрасли и адреса под картинкой не считается текстом объявления', () => {
    const footer = `<p>업종 제조업</p><p>직종 ${'영업 > 영업관리 '.repeat(30)}</p>`;
    const page = `<div class="user_content"><p>(주)회사 채용</p>${footer}</div>`;
    expect(saraminText(page)).toBe('');
  });

  it('дата — из «дней назад»', () => {
    expect(saraminDate('5일 전 등록', '2026-12-24T00:00:00.000Z')).toBe('2026-12-19T00:00:00.000Z');
  });
});

describe('JobKorea', () => {
  const routes = {
    'sitemapindex.xml':
      '<sitemapindex><sitemap><loc>https://www.jobkorea.co.kr/content/sitemapindex/agi/1.xml</loc></sitemap></sitemapindex>',
    'agi/1.xml':
      '<urlset><url><loc>https://www.jobkorea.co.kr/Recruit/GI_Read/7</loc></url></urlset>',
  };

  it('просит sitemap как XML и берёт полный текст из рамки', async () => {
    const { asked, result } = read(jobkoreaPlan, {
      ...routes,
      Comt_Ifrm: `<div id="detail-content"><p>${LONG}</p></div>`,
      'GI_Read/7': posting(),
    });
    expect((await result).vacancies[0]?.fullDescription).toBe(LONG);
    expect(asked[0]?.accept).toBe('application/xml, text/xml');
  });

  it.each([
    ['рамка не ответила', {}],
    ['объявление картинкой', { Comt_Ifrm: '<div id="detail-content"><img src="a.png"></div>' }],
  ])('%s — вакансию без текста не берёт', async (_name, frame) => {
    const { result } = read(jobkoreaPlan, {
      ...routes,
      'agi/1.xml': routes['agi/1.xml'].replace('GI_Read/7', 'GI_Read/71'),
      ...frame,
      'GI_Read/71': posting(),
    });
    expect((await result).vacancies).toEqual([]);
  });

  it('после пяти неответов подряд бросает опрос, а не стучится дальше', async () => {
    const file = Array.from(
      { length: 20 },
      (_, n) => `<url><loc>https://www.jobkorea.co.kr/Recruit/GI_Read/${n + 100}</loc></url>`,
    ).join('');
    const { asked, result } = read(jobkoreaPlan, {
      ...routes,
      'agi/1.xml': `<urlset>${file}</urlset>`,
    });
    await expect(result).rejects.toThrow('404');
    expect(asked.filter((r) => r.url.includes('GI_Read/')).length).toBe(5);
  });

  it('истёкшую, но отдаваемую вакансию не берёт', async () => {
    const { result } = read(jobkoreaPlan, {
      ...routes,
      'GI_Read/7': posting({ validThrough: '2026-12-01' }),
    });
    expect((await result).vacancies).toEqual([]);
  });
});

describe('Catho', () => {
  const routes = {
    'sitemap-index.xml':
      '<sitemapindex><sitemap><loc>https://www.catho.com.br/sitemap2/sitemap_vagas_1.xml</loc></sitemap></sitemapindex>',
    'sitemap_vagas_1.xml':
      '<urlset><url><loc>https://www.catho.com.br/vagas/dev/22/</loc></url></urlset>',
  };

  it('добавляет к разметке договор, зарплату и льготы со страницы', async () => {
    const page = `${posting()}<p>Tipo de contrato</p><p>PJ</p><h2>Sobre a empresa</h2>`;
    const { result } = read(cathoPlan, { ...routes, 'vagas/dev/22': page });
    expect((await result).vacancies[0]?.fullDescription).toContain('Tipo de contrato');
  });

  it('читает файл с новых номеров: в начале лежат закрытые', async () => {
    const file = [1, 3, 2]
      .map((n) => `<url><loc>https://www.catho.com.br/vagas/dev/${n}/</loc></url>`)
      .join('');
    const { asked, result } = read(cathoPlan, {
      ...routes,
      'sitemap_vagas_1.xml': `<urlset>${file}</urlset>`,
      'vagas/dev/': posting(),
    });
    await result;
    const pages = asked.filter((r) => r.url.includes('/vagas/dev/')).map((r) => r.url);
    expect(pages.map((url) => url.split('/').at(-2))).toEqual(['3', '2', '1']);
  });

  it('начинает с последнего файла индекса: свежие номера там', async () => {
    const index = [1, 2]
      .map(
        (n) =>
          `<sitemap><loc>https://www.catho.com.br/sitemap2/sitemap_vagas_${n}.xml</loc></sitemap>`,
      )
      .join('');
    const { asked, result } = read(cathoPlan, {
      ...routes,
      'sitemap-index.xml': `<sitemapindex>${index}</sitemapindex>`,
      'sitemap_vagas_2.xml': routes['sitemap_vagas_1.xml'],
      'vagas/dev/': posting(),
    });
    await result;
    const files = asked.filter((r) => r.url.includes('sitemap_vagas_')).map((r) => r.url);
    expect(files[0]).toContain('sitemap_vagas_2.xml');
  });

  it('скрытого работодателя не берёт', async () => {
    const page = posting({ hiringOrganization: { name: 'Empresa Confidencial' } });
    const { result } = read(cathoPlan, { ...routes, 'vagas/dev/22': page });
    expect((await result).vacancies).toEqual([]);
  });
});

describe('живость новых площадок', () => {
  it('закрытие всех четырёх подтверждает не срок давности', () => {
    for (const id of ['cbop', 'saramin', 'catho', 'jobkorea'])
      expect(confirmsLiveness(`src-fh-${id}`)).toBe(true);
  });
});
