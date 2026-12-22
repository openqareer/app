import { DatabaseSync } from 'node:sqlite';
import type { FastifyInstance } from 'fastify';
import { hhVacancyIdFromUrl } from '../../shared/hhCandidateSession';
import { preferredApplySource } from '../../shared/hhVacancySource';
import { vacancyFitPercent } from '../../shared/vacancyFitPercent';
import { autoApplyEnabled } from '../auth/autoApplyAccess';
import { userDirectoryFor } from '../auth/userDirectory';
import { hasApplyMandate } from '../candidate/applyMandate';
import { fillAutoApplyQueue, type AutoApplyFillPorts, type AutoApplyVacancy } from '../candidate/autoApplyFill';
import { SqliteCandidateAutomationRepository } from '../candidate/sqliteCandidateAutomationRepository';
import { SqliteHhSessionRepository } from '../candidate/sqliteHhSessionRepository';
import { mayHaveSent } from '../domain/autoApply';
import type { CandidateAutomationRules } from '../domain/candidateAutomation';
import { foreignSites, hasLetterContacts, letterSites } from '../domain/letterProfile';
import type { MatchedVacancyItem } from '../vacancies/multiSourceVacancyEngine';
import { candidateRoleFunctionCodes } from '../vacancies/titleParse/candidateRoleFunctions';
import { evaluateTitleRole } from '../vacancies/vacancyMatcher';
import { ensureSavedApplication } from './automationSavedApplication';
import { hasMaxPlan } from './autoApplyPorts';
import { readB640PoolRows } from './b640MatchedVacancyRoutes';
import { readB640ListContext } from './b640VacancyContext';
import type { RouteDeps } from './deps';
import type { QueuedLetterWriter } from './manualApplyRoutes';

/** Очередь на день собирается порциями: по три письма за проход. */
const TICK_MS = 10 * 60_000;
/** Первый проход — не в окне здоровья выката. */
const FIRST_RUN_MS = 5 * 60_000;
/** Письмо не написалось — к этой вакансии возвращаемся через сутки, проход идёт к следующим. */
const LETTER_RETRY_MS = 24 * 60 * 60_000;

const isTargetRole = (title: string, roles: readonly string[]): boolean =>
  evaluateTitleRole(title, roles, candidateRoleFunctionCodes(roles)) === 'target';

/** Строка подборки, на которую можно откликнуться через hh.ru по этому правилу; иначе `null`. */
export function autoApplyVacancyOf(item: MatchedVacancyItem, roles: readonly string[]): AutoApplyVacancy | null {
  const { cluster, explanation } = item;
  const route = preferredApplySource(cluster);
  if (!route.hh || hhVacancyIdFromUrl(route.url) === null) return null;
  if (explanation.roleMatch !== 'target' || !isTargetRole(cluster.canonicalTitle, roles)) return null;
  // Город, формат или занятость не подходят: такой отклик кандидат сам бы не отправил.
  if (explanation.fitView?.result?.conditionBlocks?.length) return null;
  return {
    clusterId: cluster.id,
    title: cluster.canonicalTitle,
    company: cluster.canonicalCompany,
    targetUrl: route.url,
    fit: vacancyFitPercent(explanation.fitView),
    requirements: explanation.requirements ?? { matched: 0, total: 0 },
  };
}

/** Письма, которые не написались: ключ кандидата и вакансии — до какого времени не пробовать. */
class LetterRetries {
  private readonly until = new Map<string, number>();
  private readonly key = (candidateId: string, clusterId: string) => `${candidateId}\n${clusterId}`;

  postpone(candidateId: string, clusterId: string, now = Date.now()): void {
    for (const [key, time] of this.until) if (time <= now) this.until.delete(key);
    this.until.set(this.key(candidateId, clusterId), now + LETTER_RETRY_MS);
  }

  waits(candidateId: string, clusterId: string, now = Date.now()): boolean {
    return (this.until.get(this.key(candidateId, clusterId)) ?? 0) > now;
  }
}

const errorName = (error: unknown): string => (error instanceof Error ? error.name : 'UnknownError');

/**
 * Только письмо модели по фактам профиля: шаблон без фактов сам не уходит. Ссылок и контактов модель
 * не получает, поэтому в письме они могли прийти лишь из чужого текста вакансии.
 */
function letterOf(written: Awaited<ReturnType<QueuedLetterWriter>>): string | null {
  const source = (written?.pitch as { bodySource?: string } | undefined)?.bodySource;
  return written && source === 'model' && !hasLetterContacts(written.text) ? written.text : null;
}

/** Все строки черновика резюме, в каком бы поле они ни стояли. */
function stringsOf(value: unknown): readonly string[] {
  if (typeof value === 'string') return [value];
  return value && typeof value === 'object' ? Object.values(value).flatMap(stringsOf) : [];
}

/** Адрес в письме, которого нет ни у кандидата, ни в названии компании: он пришёл из текста вакансии. */
function hasForeignSite(deps: RouteDeps, candidateId: string, clusterId: string, text: string): boolean {
  if (letterSites(text).length === 0) return false;
  const { memory, resume } = deps.candidateStore.getSnapshot(candidateId);
  const company = deps.multiSourceEngine.getActiveCluster(clusterId)?.canonicalCompany ?? '';
  const known = [...memory.map(({ statement }) => statement), ...stringsOf(resume), company];
  return foreignSites(text, known.join('\n')).length > 0;
}

interface FillStores {
  readonly repository: SqliteCandidateAutomationRepository;
  readonly hh: SqliteHhSessionRepository;
}

/** Пишет письмо и оставляет его на экране письма: кандидат одобряет ровно тот текст, что уйдёт. */
export type AutoApplyLetterWriter = QueuedLetterWriter;

export function createAutoApplyFillPorts(
  app: Pick<FastifyInstance, 'log'>,
  deps: RouteDeps,
  { repository, hh }: FillStores,
  writeLetter: AutoApplyLetterWriter,
): AutoApplyFillPorts {
  const retries = new LetterRetries();
  const vacancies = async (candidateId: string, { roles }: CandidateAutomationRules) => {
    const rows = await readB640PoolRows(deps, app, candidateId, readB640ListContext(deps, candidateId), {});
    return (rows ?? []).flatMap((item) => autoApplyVacancyOf(item, roles) ?? []);
  };
  return {
    repository,
    isAllowed: async (candidateId) =>
      hasApplyMandate(deps.capabilityConsentStore, candidateId) &&
      Boolean(hh.getSnapshot(candidateId)?.resumes.length) &&
      (await hasMaxPlan(deps, candidateId)),
    vacancies,
    fitsRoles: ({ payload }, roles) => isTargetRole(payload.title, roles),
    applications: (candidateId) => deps.candidateStore.listApplications(candidateId),
    isTaken: (candidateId, { clusterId, title, targetUrl }) => {
      const vacancyId = hhVacancyIdFromUrl(targetUrl);
      return (
        retries.waits(candidateId, clusterId) ||
        deps.candidateStore.listApplications(candidateId).some((card) => card.clusterId === clusterId) ||
        deps.candidateStore.findSentApplication(candidateId, { clusterId, title, urls: [targetUrl] }) !== null ||
        (vacancyId !== null && hh.attemptsFor(candidateId, vacancyId).some(mayHaveSent))
      );
    },
    saveCard: (candidateId, { clusterId, targetUrl }) => {
      const cluster = deps.multiSourceEngine.getActiveCluster(clusterId);
      return cluster
        ? ensureSavedApplication(deps, app.log, candidateId, { cluster, source: 'hh.ru', url: targetUrl })
        : null;
    },
    writeLetter: async (candidateId, clusterId) => {
      const letter = letterOf(
        await writeLetter(deps, app, candidateId, clusterId).catch((error: unknown) => {
          app.log.warn({ errorName: errorName(error), clusterId }, 'auto-apply-letter-failed');
          return null;
        }),
      );
      if (letter && !hasForeignSite(deps, candidateId, clusterId, letter)) return letter;
      retries.postpone(candidateId, clusterId);
      return null;
    },
  };
}

async function flaggedCandidates(deps: RouteDeps, ids: readonly string[]): Promise<readonly string[]> {
  if (ids.length === 0) return [];
  const database = new DatabaseSync(deps.config.databasePath, { readOnly: true });
  try {
    const users = await userDirectoryFor(deps.config, database).usersOfCandidates(ids);
    return ids.filter((id) => {
      const user = users.get(id);
      return user?.role === 'candidate' && autoApplyEnabled(deps.config, user.username);
    });
  } finally {
    database.close();
  }
}

/** Проход по всем, у кого автоотклики включены; сбой одного кандидата остальных не держит. */
export async function runAutoApplyFill(
  app: Pick<FastifyInstance, 'log'>,
  deps: RouteDeps,
  ports: AutoApplyFillPorts,
): Promise<void> {
  const enabled = ports.repository.listEnabledCandidateIds(new Date().toISOString());
  for (const candidateId of await flaggedCandidates(deps, enabled)) {
    try {
      const added = await fillAutoApplyQueue(ports, candidateId);
      if (added > 0) app.log.info({ candidateId, added }, 'auto-apply-filled');
    } catch (error) {
      app.log.error({ errorName: errorName(error), candidateId }, 'auto-apply-fill-failed');
    }
  }
}

export interface AutoApplyLetters {
  /** Кандидат одобрил письмо отклика: отклик из очереди уходит с этим текстом. */
  approved(candidateId: string, clusterId: string, text: string): void;
}

/**
 * B922: наполнение очереди автооткликов. Без имён в `OPENQAREER_AUTO_APPLY_USERNAMES` ничего не
 * запускается и не открывается.
 */
export function startAutoApplyFill(
  app: FastifyInstance,
  deps: RouteDeps,
  writeLetter: AutoApplyLetterWriter,
): AutoApplyLetters | null {
  if (!deps.config.autoApplyUsernames?.length) return null;
  const options = { databasePath: deps.config.databasePath, encryptionKey: deps.config.dataEncryptionKey };
  const stores = {
    repository: new SqliteCandidateAutomationRepository(options),
    hh: new SqliteHhSessionRepository(options),
  };
  const ports = createAutoApplyFillPorts(app, deps, stores, writeLetter);
  let running: Promise<void> | null = null;
  const run = () => {
    running ??= runAutoApplyFill(app, deps, ports)
      .catch((error: unknown) => app.log.error({ errorName: errorName(error) }, 'auto-apply-fill-pass-failed'))
      .finally(() => {
        running = null;
      });
  };
  const first = setTimeout(run, FIRST_RUN_MS);
  const timer = setInterval(run, TICK_MS);
  first.unref();
  timer.unref();
  app.addHook('onClose', async () => {
    clearTimeout(first);
    clearInterval(timer);
    await running;
    stores.repository.close();
    stores.hh.close();
  });
  return {
    approved: (candidateId, clusterId, text) => void stores.repository.approveLetter(candidateId, clusterId, text),
  };
}
