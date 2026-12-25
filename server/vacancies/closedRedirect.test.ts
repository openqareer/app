import { describe, expect, it, vi } from 'vitest';
import { createHttpLinkProbe, judgeLinkOutcome } from './linkLivenessProbe';
import { strictClosureProbe } from './pageConfirmedRemoval';

/** Ответы по адресу: строка — переход на неё, число — код. */
function probeOver(answers: Record<string, string | number>) {
  const fetchImpl = vi.fn(async (input: string | URL | Request) => {
    const answer = answers[String(input)] ?? 500;
    return typeof answer === 'number'
      ? new Response(null, { status: answer })
      : new Response(null, { status: 302, headers: { location: answer } });
  });
  return strictClosureProbe(createHttpLinkProbe({ fetchImpl: fetchImpl as typeof fetch }));
}

const verdict = async (url: string, answers: Record<string, string | number>) =>
  judgeLinkOutcome(await probeOver(answers)(url), url).verdict;

const GH = 'https://job-boards.greenhouse.io/meriton/jobs/5445654008';
const WK = 'https://apply.workable.com/j/197EDC9536';
const WK_FULL = 'https://apply.workable.com/joyce/j/197EDC9536';

describe('B911: явное закрытие переходом', () => {
  it('Greenhouse ?error=true и Workable ?not_found=true своей доски — снята', async () => {
    expect(await verdict(GH, { [GH]: '/meriton?error=true' })).toBe('gone');
    expect(
      await verdict(WK, { [WK]: WK_FULL.slice(26), [WK_FULL]: '/joyce/?not_found=true' }),
    ).toBe('gone');
    expect(await verdict(WK_FULL, { [WK_FULL]: '/joyce/?not_found=true' })).toBe('gone');
  });

  it('открытая вакансия Workable за коротким адресом — открыта', async () => {
    expect(await verdict(WK, { [WK]: '/joyce/j/197EDC9536', [WK_FULL]: 200 })).toBe('open');
  });

  it('Pinpoint: переход объявления на главную своего сайта — снята', async () => {
    const pp = 'https://careers.example.com/en/postings/4b9c0c9a-1111-2222-3333-444455556666';
    expect(await verdict(pp, { [pp]: 'https://careers.example.com/' })).toBe('gone');
    expect(await verdict(pp, { [pp]: 'https://other.example.com/' })).toBe('unknown');
    expect(await verdict(pp, { [pp]: '/en' })).toBe('unknown');
    expect(await verdict(pp, { [pp]: 200 })).toBe('open');
  });

  it('переход без метки, чужая доска и чужой хост — неизвестно', async () => {
    expect(await verdict(GH, { [GH]: '/meriton' })).toBe('unknown');
    expect(await verdict(GH, { [GH]: '/other?error=true' })).toBe('unknown');
    expect(await verdict(GH, { [GH]: 'https://meriton.example.com/meriton?error=true' })).toBe(
      'unknown',
    );
    expect(await verdict(WK, { [WK]: WK_FULL.slice(26), [WK_FULL]: '/joyce/' })).toBe('unknown');
  });
});
