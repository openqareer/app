import { beforeEach, describe, expect, it, vi } from 'vitest';

const net = vi.hoisted(() => ({
  pages: {} as Record<string, () => Response>,
  asked: [] as string[],
  closed: new Set<string>(),
}));

vi.mock('../connectors/publicHost', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../connectors/publicHost')>()),
  resolvesPublic: async (host: string) => !net.closed.has(host),
}));
vi.mock('../connectors/publicFetch', () => {
  const answer = async (input: string | URL) => {
    net.asked.push(String(input));
    return net.pages[String(input)]?.() ?? new Response('нет', { status: 404 });
  };
  return { publicFetch: answer, publicWebFetch: answer };
});

const LONG = 'Вы будете вести проекты и отвечать за сроки. '.repeat(8);

const { createDetailFetch } = await import('./detailFetch');
const { decodePage } = await import('./jobPageFetch');

/** У каждого теста свой сайт: правила обхода хранятся по адресу сутки. */
let site = '';
let count = 0;
beforeEach(() => {
  count += 1;
  site = `https://jobs${count}.acme-page.com`;
  net.pages = {};
  net.asked = [];
  net.closed = new Set();
});
const read = (path = '/job/1') => createDetailFetch()(`${site}${path}`, 'page');
const moved = (to: string) => () => new Response(null, { status: 302, headers: { location: to } });

describe('B886: чтение страницы вакансии на чужом сайте', () => {
  it('отдаёт текст вакансии и паузу, о которой просит robots.txt', async () => {
    net.pages[`${site}/robots.txt`] = () => new Response('User-agent: *\nCrawl-delay: 10');
    net.pages[`${site}/job/1`] = () => new Response(`<p itemprop="description">${LONG}</p>`);
    expect(await read()).toEqual({ status: 200, payload: LONG.trim(), crawlDelayMs: 10_000 });
  });

  it('страница, закрытая в robots.txt, не запрашивается', async () => {
    net.pages[`${site}/robots.txt`] = () => new Response('User-agent: *\nDisallow: /job/');
    expect(await read()).toEqual({ status: 0, disallowed: true });
    expect(net.asked).toEqual([`${site}/robots.txt`]);
  });

  it('переход во внутреннюю сеть отклоняется, запроса туда нет', async () => {
    net.closed.add('internal.acme-page.com');
    net.pages[`${site}/job/1`] = moved('https://internal.acme-page.com/admin');
    await expect(read()).rejects.toThrow('company_site_host_not_public');
    expect(net.asked).not.toContain('https://internal.acme-page.com/admin');
  });

  it('отказ сайта доходит кодом ответа', async () => {
    net.pages[`${site}/job/1`] = () => new Response('', { status: 410 });
    expect(await read()).toEqual({ status: 410 });
  });

  it('проверка Cloudflare «вы не бот» названа отдельно от обычного отказа', async () => {
    const headers = { 'cf-mitigated': 'challenge' };
    net.pages[`${site}/job/1`] = () => new Response('Just a moment', { status: 403, headers });
    expect(await read()).toEqual({ status: 403, challenged: true });
  });

  it('windows-1251 читается по заголовку и по meta, незнакомая кодировка — как UTF-8', () => {
    const cp1251 = Uint8Array.from([0xd2, 0xe5, 0xea, 0xf1, 0xf2]);
    expect(decodePage(cp1251, 'text/html; charset=windows-1251')).toBe('Текст');
    const meta = new TextEncoder().encode('<meta charset="windows-1251">');
    expect(decodePage(Uint8Array.from([...meta, ...cp1251]), 'text/html')).toContain('Текст');
    expect(decodePage(new TextEncoder().encode('Текст'), 'text/html; charset=nope')).toBe('Текст');
  });
});
