import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import { SqliteCandidateAutomationRepository } from './candidate/sqliteCandidateAutomationRepository';
import { setup } from './testHelpers/letterApprovalHarness';

const RAW = 'Добрый день. Живу в Дубае, работаю удалённо. Резюме приложено.';
const CLEAN = 'Добрый день. Резюме приложено.';
const DRAFT_URL = '/api/v1/candidate/vacancies/cluster-99/letter-draft';

type Stand = Awaited<ReturnType<typeof setup>>;

/** Одобрение, сохранённое до B946: тот же снимок с прежним текстом. */
async function storeOldApproval(stand: Stand): Promise<string> {
  const { candidates, candidateId, approve } = stand;
  const { applicationId, documentId } = (await approve({ body: CLEAN })).json().data;
  const saved = candidates.getDocument(candidateId, documentId)!;
  const snapshot = JSON.parse(Buffer.from(saved.contentBase64, 'base64').toString('utf8'));
  const old = { ...snapshot, body: RAW, approvedAt: '2030-01-01T00:00:00.000Z' };
  candidates.saveDocumentAndLinkApplicationMaterial(candidateId, applicationId, 'cover_letter', {
    kind: 'cover_letter',
    source: 'generated',
    fileName: 'approved-letter-old.json',
    mimeType: 'application/json',
    contentBase64: Buffer.from(JSON.stringify(old), 'utf8').toString('base64'),
    parseStatus: 'not_applicable',
  });
  candidates.deleteDocument(candidateId, documentId);
  return applicationId;
}

describe('B946: место жительства уходит из письма до отправки', () => {
  it('вписанную фразу одобрение убирает и сначала показывает итог', async () => {
    const { approve, readApproval } = await setup();
    const shown = await approve({ body: RAW });
    expect(shown.statusCode).toBe(409);
    expect(shown.json().error).toMatchObject({
      code: 'letter_text_cleaned',
      details: { body: CLEAN },
    });
    expect((await readApproval()).json().data.approval).toBeNull();
    expect((await approve({ body: CLEAN })).statusCode).toBe(200);
  });

  it('сохранённая правка читается без фразы и не считается устаревшей', async () => {
    const { call, readApproval } = await setup();
    await call('PUT', DRAFT_URL, { body: RAW });
    expect((await readApproval()).json().data.draft).toMatchObject({
      body: CLEAN,
      factsChanged: false,
    });
  });

  it('прежнее одобренное письмо читается без фразы и отклик не останавливает', async () => {
    const stand = await setup();
    await storeOldApproval(stand);
    expect((await stand.readApproval()).json().data.approval).toMatchObject({
      body: CLEAN,
      factsChanged: false,
    });
  });

  it('уже отправленное письмо показано таким, каким ушло', async () => {
    const stand = await setup();
    const applicationId = await storeOldApproval(stand);
    const { version } = stand.candidates.getApplication(stand.candidateId, applicationId)!;
    stand.candidates.patchApplication(stand.candidateId, applicationId, {
      expectedVersion: version,
      stage: 'applied',
    } as never);
    expect((await stand.readApproval()).json().data.approval.body).toBe(RAW);
  });

  it('письмо в очереди автооткликов уходит без фразы', () => {
    const database = new DatabaseSync(':memory:');
    database.exec(
      "CREATE TABLE candidates (id TEXT PRIMARY KEY) STRICT; INSERT INTO candidates VALUES ('alice');",
    );
    const queue = new SqliteCandidateAutomationRepository(database, Buffer.alloc(32, 12));
    const { id } = queue.addQueueItem(
      'alice',
      {
        clusterId: 'cluster-a',
        applicationId: 'application-a',
        platform: 'hh',
        title: 'COO',
        role: 'COO',
        company: 'Acme',
        targetUrl: 'https://hh.ru/vacancy/1',
        requirements: { matched: 4, total: 5 },
        letterText: RAW,
        materials: [],
      },
      'today',
      false,
      '2026-12-24T10:00:00.000Z',
    );
    expect(queue.getQueueItem('alice', id)?.payload.letterText).toBe(CLEAN);
  });
});
