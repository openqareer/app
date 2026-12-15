import { describe, expect, it } from 'vitest';
import { parseResumeContent } from '../../src/features/workspace/resumeParser';
import { newImportMemoryIdPrefix, planResumeImport } from '../domain/resumeImport';
import type { ResumeImportCommit } from './candidateStore';
import { createCandidate, createStore } from './sqliteTestHarness';

const BULLET = 'Вёл портфель из четырёх проектов модернизации.';
const DOCUMENT = [
  'Тимофеев Денис',
  'Опыт работы',
  'ООО «Северная Верфь», Мурманск — Руководитель проектов',
  'Март 2019 — настоящее время',
  BULLET,
  'Навыки',
  'Сварка, Пайка',
].join('\n');

const plan = (prefix: string) => planResumeImport(parseResumeContent(DOCUMENT), { idPrefix: newImportMemoryIdPrefix(prefix) });

function commitOf(prefix: string): ResumeImportCommit {
  const planned = plan(prefix);
  return {
    evidence: {
      sourceLabel: 'Импорт: файл',
      platform: 'file',
      sourceDigest: 'b'.repeat(64),
      entries: planned.evidence.map(({ memoryId, domain, statement }) => ({ memoryId, domain, statement })),
    },
    draft: planned.draft,
    reader: null,
  };
}

type Store = ReturnType<typeof createStore>;

function imported() {
  const store = createStore();
  const candidate = createCandidate(store);
  store.commitResumeImport(candidate.id, commitOf('11111111-1111-1111-1111-111111111111'));
  return { store, id: candidate.id };
}

const memoryOf = (store: Store, id: string) =>
  store.getSnapshot(id).memory.filter((item) => item.kind === 'fact');

function draftStatements(store: Store, id: string) {
  const snapshot = store.getSnapshot(id);
  const byId = new Map(snapshot.memory.map((item) => [item.id, item.statement]));
  const draft = snapshot.resume!.draft;
  return {
    bullets: draft.experience.flatMap((place) => place.bulletMemoryIds.map((memoryId) => byId.get(memoryId) ?? `?${memoryId}`)),
    skills: (draft.skills ?? []).map((skill) => byId.get(skill.evidenceMemoryId ?? '') ?? '?'),
  };
}

/** Факт появляется в профиле не из файла: вручную или механикой, под своим id. */
function addOutsideFile(store: Store, id: string, domain: 'responsibility' | 'skill', statement: string) {
  const [memoryId] = store.importResumeEvidence(id, {
    sourceLabel: 'Добавлено вручную',
    sourceDigest: `c${domain}`.padEnd(64, 'c'),
    entries: [{ memoryId: crypto.randomUUID(), domain, statement }],
  }).memoryIds;
  store.reviewMemories(id, [memoryId!], 'confirm');
  return memoryId!;
}

describe('B811: отклонённое — решение человека по факту из файла', () => {
  it('удалил пункт из файла, вернул вручную и подтвердил: новая загрузка файла его не убирает', () => {
    const { store, id } = imported();
    const rejected = memoryOf(store, id).find((fact) => fact.statement === BULLET)!;
    store.reviewMemories(id, [rejected.id], 'delete');
    addOutsideFile(store, id, 'responsibility', BULLET);

    store.commitResumeImport(id, commitOf('22222222-2222-2222-2222-222222222222'));

    expect(draftStatements(store, id).bullets).toEqual([BULLET]);
  });

  it('пункт, удалённый человеком и не возвращённый, остаётся удалённым после новой загрузки', () => {
    const { store, id } = imported();
    const rejected = memoryOf(store, id).find((fact) => fact.statement === BULLET)!;
    store.reviewMemories(id, [rejected.id], 'delete');

    store.commitResumeImport(id, commitOf('33333333-3333-3333-3333-333333333333'));

    expect(draftStatements(store, id).bullets).toEqual([]);
  });

  it('навык, отменённый откатом проверки навыков, не считается отклонённым: он есть в файле и остаётся', () => {
    const { store, id } = imported();
    const skill = plan('11111111-1111-1111-1111-111111111111').evidence.find((item) => item.domain === 'skill')!;
    const added = addOutsideFile(store, id, 'skill', skill.statement);
    store.reviewMemories(id, [added], 'delete');

    store.commitResumeImport(id, commitOf('44444444-4444-4444-4444-444444444444'));

    expect(draftStatements(store, id).skills).toContain(skill.statement);
  });
});
