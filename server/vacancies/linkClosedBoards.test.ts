import { describe, expect, it } from 'vitest';
import { createHttpLinkProbe, judgeLinkOutcome } from './linkLivenessProbe';

const INHIRE = 'https://pantheon.inhire.app/vagas/68180533-a277-4835-b00f-11c7cf406635/analista';
const CAREERPLUG = 'https://jimmys-tavern.careerplug.com/jobs/3602666';

async function judge(url: string, response: () => Response) {
  const asked: { url: string; headers: Headers }[] = [];
  const probe = createHttpLinkProbe({
    fetchImpl: async (input, init) => {
      asked.push({ url: String(input), headers: new Headers(init?.headers) });
      return response();
    },
  });
  const outcome = await probe(url);
  return { ...judgeLinkOutcome(outcome, url), asked };
}

const json = (status: number, body: unknown) => () =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const redirect = (location: string) => () =>
  new Response(null, { status: 302, headers: { location } });

describe('InHire: снятие видно только по карточке API (B886)', () => {
  it('спрашивает карточку с именем доски, 404 — снята', async () => {
    const result = await judge(INHIRE, json(404, { message: 'Job page not found' }));

    expect(result.verdict).toBe('gone');
    expect(result.asked).toHaveLength(1);
    expect(result.asked[0]!.url).toBe(
      'https://api.inhire.app/job-posts/public/pages/68180533-a277-4835-b00f-11c7cf406635',
    );
    expect(result.asked[0]!.headers.get('x-tenant')).toBe('pantheon');
  });

  it('опубликованная — открыта', async () => {
    expect((await judge(INHIRE, json(200, { status: 'published' }))).verdict).toBe('open');
  });

  it('скрытая из списка — неизвестно', async () => {
    expect((await judge(INHIRE, json(200, { status: 'unlisted' }))).verdict).toBe('unknown');
  });
});

// B985: пока действует придержка CareerPlug, переход пишется в журнал и вакансию не снимает.
describe('CareerPlug: переезд доски на партнёрский домен (B886)', () => {
  it('переход с вакансии на корень партнёрского домена той же доски — придержана', async () => {
    const result = await judge(CAREERPLUG, redirect('https://jimmys-tavern.r365hire.com/'));

    expect(result.verdict).toBe('unknown');
  });

  it.each(['https://app.careerplug.com/jobs', 'https://jimmys-tavern.sfagentjobs.com/'])(
    'переход на %s — придержана',
    async (location) => {
      expect((await judge(CAREERPLUG, redirect(location))).verdict).toBe('unknown');
    },
  );

  it('переход на форму отклика той же вакансии — открыта', async () => {
    const result = await judge(CAREERPLUG, redirect(`${CAREERPLUG}/apps/new`));

    expect(result.verdict).toBe('open');
  });

  it.each([
    'https://other-board.r365hire.com/',
    'https://jimmys-tavern.example.com/',
    'https://jimmys-tavern.r365hire.com/jobs/3602666/apps/new',
  ])('переход на %s снятием не считается', async (location) => {
    expect((await judge(CAREERPLUG, redirect(location))).verdict).toBe('open');
  });
});
