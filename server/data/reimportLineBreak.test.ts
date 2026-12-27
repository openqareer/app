import { describe, expect, it } from 'vitest';
import type { ParsedResume } from '../../src/features/workspace/resumeParser';
import { planResumeImport } from '../domain/resumeImport';
import { createCandidate, createStore } from './sqliteTestHarness';

const project = (description: string) => ({ name: 'Campus launch', current: false, description });
const GLUED = 'Launched a campus worth $10M+.Managed the relocation of the office.';
const SPACED = 'Launched a campus worth $10M+. Managed the relocation of the office.';

function linkedinImport(description: string, digest: string) {
  const parsed = {
    contact: { links: [] },
    experience: [],
    education: [],
    skills: [],
    courses: [],
    tests: [],
    recommendations: [],
    languages: [],
    certifications: [],
    projects: [project(description)],
    achievements: [],
  } as unknown as ParsedResume;
  const { evidence, draft } = planResumeImport(parsed, {
    idPrefix: `imp${digest.repeat(10)}`,
    schemaVersion: 2,
  });
  return {
    evidence: {
      sourceLabel: 'Импорт: linkedin',
      sourceDigest: digest.repeat(64),
      entries: evidence,
    },
    draft,
    sourceReceipt: {
      platform: 'linkedin' as const,
      accessMode: 'native_session_snapshot' as const,
      sourceUrl: 'https://www.linkedin.com/in/synthetic-source-731/',
      capturedAt: '2026-12-25T10:00:00.000Z',
      importDigest: digest.repeat(64),
    },
  };
}

describe('B964: потерянный пробел на переносе строки в LinkedIn', () => {
  it('повторный импорт с пробелом не удваивает ни проект, ни его факт', () => {
    const store = createStore();
    const { id } = createCandidate(store);
    store.commitResumeImport(id, linkedinImport(GLUED, 'a'));
    store.commitResumeImport(id, linkedinImport(SPACED, 'b'));
    const { memory, resume } = store.getSnapshot(id);
    const known = new Set(memory.map((fact) => fact.id));
    expect(memory.filter(({ statement }) => statement.includes('Campus launch'))).toHaveLength(1);
    expect(resume?.draft.projects).toHaveLength(1);
    expect(known.has(resume!.draft.projects![0]!.evidenceMemoryId!)).toBe(true);
    // Профиль главный (B951): то, что в нём уже стоит, импорт не переписывает.
    expect(resume!.draft.projects![0]!.description).toBe(GLUED);
  });
});
