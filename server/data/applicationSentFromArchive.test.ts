import { randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { describe, expect, it } from 'vitest';
import type { ApplicationStage } from '../../shared/applicationStage';
import { SealedText } from './sealedText';
import { SEO_GOAL_MIGRATION } from './seoGoalSchema';
import { SqliteApplicationRepository } from './sqliteApplicationRepository';
import { MIGRATION_33, MIGRATION_38 } from './sqliteSchema';

/** B870: отклик ушёл компании, а карточка осталась в «Архиве». */
const vacancy = { title: 'Операционный директор', company: 'КАДиС', url: 'https://hh.ru/vacancy/1', source: 'hh' };
const ARCHIVED_AT = '2026-12-14T10:00:00.000Z';
const SENT_AT = '2026-12-16T10:32:00.000Z';

function createRepo(): SqliteApplicationRepository {
  const database = new DatabaseSync(':memory:', { enableForeignKeyConstraints: true });
  database.exec('CREATE TABLE candidates (id TEXT PRIMARY KEY) STRICT;');
  database.exec(MIGRATION_33);
  database.exec(MIGRATION_38);
  database.exec(SEO_GOAL_MIGRATION);
  database.prepare("INSERT INTO candidates (id) VALUES ('c')").run();
  return new SqliteApplicationRepository(database, new SealedText(randomBytes(32)));
}

function archivedCard(repo: SqliteApplicationRepository, before: ApplicationStage = 'saved') {
  const created = repo.create('c', { clusterId: 'v', stage: before, vacancy, occurredAt: '2026-12-01T00:00:00.000Z' });
  return repo.patch('c', created.id, { expectedVersion: created.version, stage: 'archived', occurredAt: ARCHIVED_AT });
}

const legacy = (appliedAt: string | null) => [{ clusterId: 'v', vacancy, appliedAt }];
const card = (repo: SqliteApplicationRepository) => repo.list('c')[0]!;

describe('confirmed sending of an archived card (B870)', () => {
  it('raises a card archived before sending, with the sending event and date', () => {
    const repo = createRepo();
    const archived = archivedCard(repo);
    repo.recordLegacyApplied('c', 'v', vacancy, SENT_AT);

    expect(card(repo)).toMatchObject({ stage: 'applied', archiveReason: null, archivePreviousStage: null, closedReason: null, stageChangedAt: SENT_AT });
    expect(repo.listEvents('c', archived.id).at(-1)).toMatchObject({ fromStage: 'archived', toStage: 'applied', occurredAt: SENT_AT });
  });

  it('raises a card set aside with a reason and clears the reason', () => {
    const repo = createRepo();
    repo.create('c', { clusterId: 'v', stage: 'saved', vacancy });
    repo.archiveSavedByCluster('c', 'v', 'salary', ARCHIVED_AT);
    repo.recordLegacyApplied('c', 'v', vacancy, SENT_AT);

    expect(card(repo)).toMatchObject({ stage: 'applied', closedReason: null, archiveReason: null });
  });

  it.each(['applied', 'interview'] as const)('keeps in the archive a card that had reached %s', (before) => {
    const repo = createRepo();
    const archived = archivedCard(repo, before);
    const events = repo.listEvents('c', archived.id).length;
    repo.recordLegacyApplied('c', 'v', vacancy, SENT_AT);

    expect(card(repo).stage).toBe('archived');
    expect(repo.listEvents('c', archived.id)).toHaveLength(events);
  });

  it('repairs once a sending recorded before the fix', () => {
    const repo = createRepo();
    const archived = archivedCard(repo);
    repo.migrateLegacyApplied('c', legacy(SENT_AT));
    const events = repo.listEvents('c', archived.id).length;
    repo.migrateLegacyApplied('c', legacy(SENT_AT));

    expect(card(repo)).toMatchObject({ stage: 'applied', stageChangedAt: SENT_AT });
    expect(repo.listEvents('c', archived.id)).toHaveLength(events);
  });

  it.each([
    ['archived after sending', '2026-12-13T00:00:00.000Z'],
    ['no sending date', null],
  ])('leaves the archive alone: %s', (_name, appliedAt) => {
    const repo = createRepo();
    archivedCard(repo);
    repo.migrateLegacyApplied('c', legacy(appliedAt));

    expect(card(repo).stage).toBe('archived');
  });

  it('clears the reason when the candidate moves the card out of the archive', () => {
    const repo = createRepo();
    repo.create('c', { clusterId: 'v', stage: 'saved', vacancy });
    repo.archiveSavedByCluster('c', 'v', 'salary', ARCHIVED_AT);
    const set = card(repo);
    repo.patch('c', set.id, { expectedVersion: set.version, stage: 'applied' });

    expect(card(repo)).toMatchObject({ stage: 'applied', closedReason: null, archiveReason: null });
  });
});
