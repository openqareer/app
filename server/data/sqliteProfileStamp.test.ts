import { describe, expect, it } from 'vitest';
import { parseResumeContent } from '../../src/features/workspace/resumeParser';
import { newImportMemoryIdPrefix, planResumeImport } from '../domain/resumeImport';
import type { ResumeImportCommit } from './candidateStore';
import { ProfileChangedSinceImportError } from './store/errors';
import { createCandidate, createStore } from './sqliteTestHarness';

const DOCUMENT = [
  'Тимофеев Денис',
  'Опыт работы',
  'ООО «Северная Верфь», Мурманск — Руководитель проектов',
  'Март 2019 — настоящее время',
  'Вёл портфель из четырёх проектов модернизации.',
].join('\n');

function commitOf(prefix: string): ResumeImportCommit {
  const plan = planResumeImport(parseResumeContent(DOCUMENT), { idPrefix: newImportMemoryIdPrefix(prefix) });
  return {
    evidence: {
      sourceLabel: 'Импорт: файл',
      platform: 'file',
      sourceDigest: 'a'.repeat(64),
      entries: plan.evidence.map(({ memoryId, domain, statement }) => ({ memoryId, domain, statement })),
    },
    draft: plan.draft,
    reader: null,
  };
}

function imported() {
  const store = createStore();
  const candidate = createCandidate(store);
  store.commitResumeImport(candidate.id, commitOf('11111111-1111-1111-1111-111111111111'));
  return { store, id: candidate.id };
}

const factsOf = (store: ReturnType<typeof createStore>, id: string) =>
  store.getSnapshot(id).memory.filter((memory) => memory.kind === 'fact');

describe('B811: отпечаток профиля для уточнения моделью', () => {
  it('не меняется, пока человек ничего не трогал', () => {
    const { store, id } = imported();
    expect(store.profileStamp(id)).toBe(store.profileStamp(id));
  });

  it.each([
    ['подтвердил факт', (store: ReturnType<typeof createStore>, id: string) =>
      store.reviewMemories(id, [factsOf(store, id)[0]!.id], 'confirm')],
    ['исправил факт', (store: ReturnType<typeof createStore>, id: string) =>
      store.changeMemory(id, factsOf(store, id)[0]!.id, { action: 'correct', statement: 'Другой текст пункта.' })],
    ['отклонил факт', (store: ReturnType<typeof createStore>, id: string) =>
      store.reviewMemories(id, [factsOf(store, id)[0]!.id], 'delete')],
  ])('меняется, когда человек %s', async (_name, act) => {
    const { store, id } = imported();
    const before = store.profileStamp(id);
    await new Promise((resolve) => setTimeout(resolve, 5));
    act(store, id);
    expect(store.profileStamp(id)).not.toBe(before);
  });

  it('уточнение со старым отпечатком не пишется и ничего не меняет', async () => {
    const { store, id } = imported();
    const stamp = store.profileStamp(id);
    await new Promise((resolve) => setTimeout(resolve, 5));
    store.reviewMemories(id, [factsOf(store, id)[0]!.id], 'confirm');
    const before = factsOf(store, id).map((fact) => [fact.id, fact.status, fact.statement]);

    expect(() =>
      store.commitResumeImport(id, { ...commitOf('22222222-2222-2222-2222-222222222222'), refinement: { profileStamp: stamp } }),
    ).toThrow(ProfileChangedSinceImportError);

    expect(factsOf(store, id).map((fact) => [fact.id, fact.status, fact.statement])).toEqual(before);
  });

  it('уточнение с верным отпечатком пишется', () => {
    const { store, id } = imported();
    const committed = store.commitResumeImport(id, {
      ...commitOf('33333333-3333-3333-3333-333333333333'),
      refinement: { profileStamp: store.profileStamp(id) },
    });
    expect(committed.evidence.memoryIds.length).toBeGreaterThan(0);
  });
});
