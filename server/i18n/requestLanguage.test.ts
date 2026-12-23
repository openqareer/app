import Fastify from 'fastify';
import { afterEach, describe, expect, it } from 'vitest';
import { createTranslator, setTranslatorSource, t } from '../../shared/i18n/t';
import { registerRequestLanguage, requestLanguage, setRequestLanguage } from './requestLanguage';

const english = createTranslator('en', { Сохранить: ['Save'] });
const russian = createTranslator('ru');

afterEach(() => setTranslatorSource(null));

/** Каждый запрос ждёт, пока до той же точки дойдут все остальные: контексты живут одновременно. */
function barrier(parties: number): () => Promise<void> {
  let arrived = 0;
  let open = () => {};
  const opened = new Promise<void>((resolve) => (open = resolve));
  return async () => {
    arrived += 1;
    if (arrived === parties) open();
    await opened;
  };
}

async function harness(parties: number) {
  const app = Fastify();
  registerRequestLanguage(app);
  setTranslatorSource(() => (requestLanguage() === 'en' ? english : russian));
  const meet = barrier(parties);
  app.post<{ Body: { language: 'ru' | 'en' } }>('/text', async (request) => {
    setRequestLanguage(request, request.body.language);
    const before = t('Сохранить');
    await meet();
    await new Promise((resolve) => setTimeout(resolve, request.body.language === 'en' ? 5 : 1));
    return { before, after: t('Сохранить') };
  });
  await app.listen({ port: 0, host: '127.0.0.1' });
  const { port } = app.server.address() as { port: number };
  const ask = async (language: 'ru' | 'en') => {
    const response = await fetch(`http://127.0.0.1:${port}/text`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ language, padding: 'x'.repeat(200_000) }),
    });
    return (await response.json()) as { before: string; after: string };
  };
  return { app, ask };
}

describe('B845: язык запроса', () => {
  it('два одновременных запроса с телом отвечают каждый на своём языке', async () => {
    const { app, ask } = await harness(2);
    const [ru, en] = await Promise.all([ask('ru'), ask('en')]);
    await app.close();
    expect(ru).toEqual({ before: 'Сохранить', after: 'Сохранить' });
    expect(en).toEqual({ before: 'Save', after: 'Save' });
  });

  it('двадцать одновременных запросов вперемешку не путают язык', async () => {
    const languages = Array.from(
      { length: 20 },
      (_, index) => (index % 2 ? 'en' : 'ru') as 'ru' | 'en',
    );
    const { app, ask } = await harness(languages.length);
    const answers = await Promise.all(languages.map(ask));
    await app.close();
    expect(answers.map((answer) => answer.after)).toEqual(
      languages.map((language) => (language === 'en' ? 'Save' : 'Сохранить')),
    );
  });

  it('вне запроса язык русский', () => {
    expect(requestLanguage()).toBe('ru');
  });
});
