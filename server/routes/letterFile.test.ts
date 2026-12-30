import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { describe, expect, it } from 'vitest';
import { LETTER, setup } from '../testHelpers/letterApprovalHarness';
import { goingLetterText } from './autoApplyFillJob';
import { approvedTextOf, type LetterFileDeps } from './letterFileRoutes';

const ORIGIN = 'http://localhost:3000';
const BODY = [
  'Добрый день — меня зовут Мила. Head of Platform, бюджет $4.2M, команда 120+ человек.',
  'Подъём «Платформы»: №1 в отрасли; office workflow, first offline affiliate — без остановок и с ростом выручки на 35 % за год, что подтверждает опыт перехода на новую архитектуру.',
  'Готов обсудить.\nМила Пример',
].join('\n\n');
const flat = (text: string) => text.replace(/\s+/gu, ' ').trim();

async function read(pdf: Buffer) {
  const document = await getDocument({ data: new Uint8Array(pdf) }).promise;
  const pages = await Promise.all(
    Array.from({ length: document.numPages }, async (_, index) => {
      const { items } = await (await document.getPage(index + 1)).getTextContent();
      return items.map((item) => ('str' in item ? `${item.str}${item.hasEOL ? '\n' : ''}` : ''));
    }),
  );
  const { info } = await document.getMetadata();
  return { text: pages.flat().join(''), info: JSON.stringify(info) };
}

async function stand() {
  const base = await setup('Head of Platform');
  const { applicationId } = (await base.approve({ body: BODY })).json().data as {
    applicationId: string;
  };
  const url = (id: string) => `/api/v1/candidate/applications/${id}/letter-file`;
  const file = (text: string = BODY, id = applicationId) => base.call('POST', url(id), { text });
  return { ...base, applicationId, url, file };
}

describe('B922: одобренное письмо отклика файлом', { timeout: 90_000 }, () => {
  it('в PDF дословно одобренный текст, в свойствах файла нет нашего имени', async () => {
    const response = await (await stand()).file();
    expect(response.statusCode).toBe(200);
    expect(response.headers['cache-control']).toContain('no-store');
    const { type, base64 } = response.json().data;
    expect(type).toBe('application/pdf');
    const { text, info } = await read(Buffer.from(base64, 'base64'));
    expect(flat(text)).toBe(flat(BODY));
    expect(`${text}${info}`).not.toMatch(/openqareer|pdfkit/iu);
  });

  it('другой текст, прежнее одобрение и чужой отклик — отказ', async () => {
    const { app, approve, auth, applicationId, candidates, file, url } = await stand();
    expect((await file(`${BODY} И ещё строка`)).statusCode).toBe(404);
    expect((await file(BODY, 'нет-такого')).statusCode).toBe(404);
    await approve({ body: LETTER.body });
    expect((await file(BODY)).statusCode).toBe(404);
    expect((await file(LETTER.body)).statusCode).toBe(200);

    const account = { username: 'candidate.other', password: 'candidate-other-password' };
    await auth.seedAccounts([{ ...account, role: 'candidate' }], candidates);
    const headers = { origin: ORIGIN };
    const login = await app.inject({
      ...{ method: 'POST', url: '/api/v1/auth/login', headers, payload: account },
    });
    const cookie = String(login.headers['set-cookie']).split(';')[0]!;
    const payload = { text: LETTER.body };
    const request = { method: 'POST', url: url(applicationId), payload } as const;
    const foreign = await app.inject({ ...request, headers: { ...headers, cookie } });
    expect(foreign.statusCode).toBe(404);
    expect(foreign.json().error.code).toBe('approved_letter_missing');
    expect((await app.inject({ ...request, headers })).statusCode).toBe(401);
  });

  it('автоотклик: письмо, одобренное правилом, собирается только для своего отклика', async () => {
    const { applicationId, candidates, candidateId } = await stand();
    const payload = { letterText: 'Письмо из очереди', approvalType: 'automatic_consent' } as never;
    const item = { applicationId, payload };
    expect(goingLetterText(item, applicationId)).toBe('Письмо из очереди');
    expect(goingLetterText(item, 'другой')).toBeNull();
    const waits = { applicationId, payload: { letterText: 'Ждёт одобрения' } as never };
    expect(goingLetterText(waits, applicationId)).toBeNull();
    const deps = {
      candidateStore: candidates,
      autoApplyLetters: { goingText: () => goingLetterText(item, applicationId) },
    } as unknown as LetterFileDeps;
    const find = (text: string) => approvedTextOf(deps, candidateId, applicationId, text);
    expect(find('Письмо из очереди')).toBe('Письмо из очереди');
    expect(find('Другой текст')).toBeNull();
  });

  it('без текста и с лишними полями файла нет', async () => {
    const { call, url, applicationId } = await stand();
    for (const payload of [{}, { text: '  ' }, { text: 'a'.repeat(10_001) }, { text: 'a', x: 1 }])
      expect((await call('POST', url(applicationId), payload)).statusCode).toBe(400);
  });
});
