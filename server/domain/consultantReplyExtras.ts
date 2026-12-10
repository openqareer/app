import {
  isConsultantReplyAction,
  CONSULTANT_REPLY_MAX_ACTIONS,
  CONSULTANT_REPLY_MAX_LINKS,
  type ConsultantReplyAction,
  type ConsultantReplyExtras,
} from '../../shared/consultantReply';
import type { CoachTurnResult } from './coach';

/** Запись памяти кандидата: по ней проверяется, что ссылка ведёт на его запись. */
export interface ReplyMemory {
  readonly id: string;
  readonly sensitive: boolean;
}

/** Раздел кабинета, где делается предложенный шаг; шаги без экрана не показываются. */
const ACTION_OF_KIND: Readonly<Record<string, ConsultantReplyAction>> = {
  'resume.draft': 'profile',
  'resume.revise': 'profile',
  'career.role.add': 'career',
  'career.role.remove': 'career',
  'career.conditions.update': 'career',
  'vacancies.search': 'vacancies',
  'vacancies.local_query': 'vacancies',
  'company.evaluate': 'vacancies',
  'market.evaluate': 'vacancies',
  'cover_letter.draft': 'letter',
  'application.prepare': 'letter',
  'application.submit': 'responses',
};

const MARKET_REF = /^market:hh:([A-Za-z0-9_-]{1,128})$/u;
const LETTER_KINDS: ReadonlySet<string> = new Set(['cover_letter.draft', 'application.prepare']);
const MEMORY_REF = /^memory:([A-Za-z0-9_-]{1,120})$/u;

function unique<T>(items: readonly T[]): T[] {
  return [...new Set(items)];
}

function evidenceRefs(result: CoachTurnResult): string[] {
  const proposals = result.actionProposals.flatMap((proposal) => proposal.evidenceRefs);
  const contributions = (result.intelligence?.roleContributions ?? []).flatMap(
    (contribution) => contribution.evidenceRefs,
  );
  return [...proposals, ...contributions];
}

/**
 * B688: действия и ссылки под ответом консультанта из уже проверенного результата хода.
 * Шаги берутся из `actionProposals`, а без них — из `nextSection` консультанта (B745);
 * ссылки — из доказательств, и только на несекретные записи этого кандидата.
 */
/** Ссылки hh.ru из доказательств предложений письма: по ним сервер ищет вакансию кабинета. */
export function letterMarketIds(result: CoachTurnResult): string[] {
  return unique(
    result.actionProposals
      .filter((proposal) => LETTER_KINDS.has(proposal.kind))
      .flatMap((proposal) => proposal.evidenceRefs)
      .flatMap((ref) => MARKET_REF.exec(ref)?.[1] ?? []),
  );
}

/**
 * `resolveVacancy` по id вакансии hh.ru отдаёт id вакансии кабинета; без неё «Открыть письмо»
 * не к чему привязать, и действия `letter` в ответе нет.
 */
export function replyExtrasOf(
  result: CoachTurnResult,
  memory: readonly ReplyMemory[],
  resolveVacancy: (marketId: string) => string | undefined = () => undefined,
): Omit<ConsultantReplyExtras, 'messageId'> {
  const vacancyId = letterMarketIds(result).flatMap((id) => resolveVacancy(id) ?? [])[0];
  const own = new Set(memory.filter((item) => !item.sensitive).map((item) => item.id));
  const proposed = unique(
    result.actionProposals.flatMap((proposal) => ACTION_OF_KIND[proposal.kind] ?? []),
  )
    .filter((action) => action !== 'letter' || vacancyId !== undefined)
    .slice(0, CONSULTANT_REPLY_MAX_ACTIONS);
  // B745: в диалоге стратег не зовётся; раздел совета называет сам консультант.
  const actions =
    proposed.length > 0 || !isConsultantReplyAction(result.nextSection)
      ? proposed
      : [result.nextSection];
  const memoryIds = unique(
    evidenceRefs(result).flatMap((ref) => {
      const id = MEMORY_REF.exec(ref)?.[1];
      return id && own.has(id) ? [id] : [];
    }),
  ).slice(0, CONSULTANT_REPLY_MAX_LINKS);
  return { actions, memoryIds, ...(actions.includes('letter') && vacancyId ? { vacancyId } : {}) };
}
