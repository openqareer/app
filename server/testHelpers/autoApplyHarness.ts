import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { afterEach } from 'vitest';
import type { AutoApplyPlatform, AutoApplyReport, AutoApplyResult, AutoApplyResume } from '../../shared/autoApply';
import type { HhResumeSnapshot } from '../../shared/hhCandidateSession';
import { createAutoApplyService, type AutoApplyPorts } from '../candidate/autoApplyDevice';
import { SqliteCandidateActionRepository } from '../candidate/sqliteCandidateActionRepository';
import { SqliteCandidateAutomationRepository } from '../candidate/sqliteCandidateAutomationRepository';
import { SqliteHhSessionRepository } from '../candidate/sqliteHhSessionRepository';

const KEY = Buffer.alloc(32, 29);
/** Понедельник, 10:00 по Москве: окна всех площадок открыты. */
const START = Date.parse('2026-10-12T07:00:00.000Z');
export const at = (minutes: number): Date => new Date(START + minutes * 60_000);
export const BOTH: readonly AutoApplyPlatform[] = ['hh', 'linkedin'];
export const RESUME: AutoApplyResume = { kind: 'targeted', versionId: 'v1', documentId: 'd1', snapshotAt: at(0).toISOString() };
const SNAPSHOT = {
  resumes: [{ id: 'resume-1', title: 'Технический директор' }],
  selected: { id: 'resume-1' },
  readAt: at(0).toISOString(),
} as unknown as HhResumeSnapshot;

const cleanups: Array<() => void> = [];
afterEach(() => cleanups.splice(0).forEach((cleanup) => cleanup()));

/** Резюме hh.ru кандидат подтвердил. */
const CONFIRMED_HH: Pick<AutoApplyPorts, 'confirmedResumes' | 'resumeFor' | 'isResumeFresh'> = {
  confirmedResumes: () => new Set(['resume-1']),
  resumeFor: (snapshot) => snapshot,
  isResumeFresh: () => true,
};

export function setup(platforms: readonly AutoApplyPlatform[] = BOTH, overrides: Partial<AutoApplyPorts> = {}) {
  const directory = mkdtempSync(path.join(tmpdir(), 'auto-apply-'));
  const databasePath = path.join(directory, 'app.sqlite');
  const database = new DatabaseSync(databasePath);
  database.exec("CREATE TABLE candidates (id TEXT PRIMARY KEY) STRICT; INSERT INTO candidates VALUES ('alice');");
  const repository = new SqliteCandidateAutomationRepository(database, KEY);
  const actions = new SqliteCandidateActionRepository(database);
  const hh = new SqliteHhSessionRepository({ databasePath, encryptionKey: KEY });
  cleanups.push(() => {
    hh.close();
    database.close();
    rmSync(directory, { recursive: true, force: true });
  });
  repository.acceptConsent('alice', 'drafts', 'B452-1', 'drafts');
  repository.acceptConsent('alice', 'send_after_approval', 'B452-1', 'send');
  repository.saveSettings(
    'alice',
    {
      enabled: true,
      mode: 'approval_required',
      rules: { roles: ['CTO'], minimumMatchPercent: 80, platforms: [...platforms], excludeStopCompanies: true },
    },
    at(0).toISOString(),
  );
  hh.saveSnapshot('alice', SNAPSHOT);
  const applied: string[] = [];
  const spent: string[] = [];
  const refunded: string[] = [];
  const charged: string[] = [];
  const service = createAutoApplyService({
    repository,
    actions,
    hh,
    plan: async () => ({ allowed: true, spend: (key) => spent.push(key) > 0, charge: (key) => void charged.push(key) }),
    refund: (_candidateId, key) => void refunded.push(key),
    hasMandate: () => true,
    applications: () => [],
    alreadySent: () => false,
    isOpenVacancy: () => true,
    ...CONFIRMED_HH,
    ownResume: () => RESUME,
    siteForm: ({ payload }) => `${payload.targetUrl}/apply`,
    markApplied: (_candidateId, { applicationId }) => void applied.push(applicationId!),
    random: () => 0,
    ...overrides,
  });
  const claim = (minute: number, supported: readonly AutoApplyPlatform[] = BOTH) => service.claim('alice', at(minute), supported);
  const settle = (taskId: string, result: AutoApplyReport, minute: number) => service.settle('alice', taskId, result, at(minute));
  return { repository, actions, hh, service, claim, settle, applied, spent, refunded, charged };
}

export type Harness = ReturnType<typeof setup>;

const TARGETS: Readonly<Record<AutoApplyPlatform, (id: string) => string>> = {
  hh: (id) => `https://hh.ru/vacancy/${id}`,
  linkedin: (id) => `https://www.linkedin.com/jobs/view/${id}`,
  site: (id) => `https://jobs.lever.co/acme/${id}`,
};

export function queue({ repository }: Harness, platform: AutoApplyPlatform, id: string, minute = 0, targetUrl = TARGETS[platform](id), approvedBy: 'candidate' | 'automatic_consent' = 'candidate') {
  const now = at(minute).toISOString();
  const item = repository.addQueueItem(
    'alice',
    {
      clusterId: id,
      applicationId: `card-${id}`,
      platform,
      title: 'CTO',
      role: 'CTO',
      company: `Компания ${id}`,
      targetUrl,
      requirements: { matched: 4, total: 5 },
      letterText: `Письмо ${id}`,
      materials: [],
    },
    'today',
    false,
    now,
  );
  return repository.transitionQueueItem('alice', item.id, 'approve', now, approvedBy)!;
}

export const runtime = ({ repository }: Harness) => repository.schedulerRepository.getRuntime('alice');
export const NOT_SUBMITTED = (failureCode: string): AutoApplyResult => ({ outcome: 'failed', failureCode, submitted: false });
