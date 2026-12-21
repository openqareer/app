import {
  CONSULTANT_REPLY_MAX_ACTIONS,
  CONSULTANT_REPLY_MAX_LINKS,
  isConsultantReplyAction,
  type ConsultantReplyAction,
  type ConsultantReplyExtras,
} from '../../../../shared/consultantReply';
import {
  factCorrectionSchema,
  type FactCorrectionProposal,
} from '../../../../shared/factCorrection';
import type { CandidateMemory } from '../../coach/coachApi';
import { t } from '../../../../shared/i18n/t';
import type { IconName } from '../kit/Icon';
import { buildNodePath } from '../routes';

export type { ConsultantReplyAction, ConsultantReplyExtras };

export interface ReplyActionLink {
  readonly label: string;
  readonly icon: IconName;
  readonly to: string;
}

const actionLinks = (): Readonly<Record<ConsultantReplyAction, ReplyActionLink>> => ({
  profile: { label: t('Открыть в профиле'), icon: 'profile', to: buildNodePath('s01') },
  career: { label: t('Открыть «Карьеру»'), icon: 'career', to: buildNodePath('s09') },
  vacancies: { label: t('Открыть вакансии'), icon: 'search', to: buildNodePath('s07') },
  responses: { label: t('Открыть отклики'), icon: 'send', to: buildNodePath('o01') },
  letter: { label: t('Открыть письмо'), icon: 'mail', to: buildNodePath('o01') },
});

/** «Открыть письмо» ведёт в окно отклика на вакансию из реплики; без вакансии кнопки нет. */
export function actionLink(
  action: ConsultantReplyAction,
  vacancyId?: string,
): ReplyActionLink | null {
  const links = actionLinks();
  if (action !== 'letter') return links[action];
  return vacancyId
    ? { ...links.letter, to: buildNodePath('o02', { responseId: vacancyId }) }
    : null;
}

function strings(value: unknown, max: number): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string' && item.length > 0)
    .slice(0, max);
}

function readProposals(value: unknown): FactCorrectionProposal[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item): FactCorrectionProposal[] => {
    const { place, ...change } = (item ?? {}) as Record<string, unknown>;
    const parsed = factCorrectionSchema.safeParse(change);
    return parsed.success && typeof place === 'string' ? [{ ...parsed.data, place }] : [];
  });
}

/** Действия и ссылки из ответа сервера: неизвестные действия и пустые строки отбрасываются. */
export function readReplies(value: unknown): ConsultantReplyExtras[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item): ConsultantReplyExtras[] => {
    if (!item || typeof item !== 'object') return [];
    const {
      messageId,
      actions,
      memoryIds,
      vacancyId,
      corrections,
      resumeFactId,
      resumeRewordPlace,
    } = item as Record<string, unknown>;
    if (typeof messageId !== 'string' || !messageId) return [];
    const vacancy = typeof vacancyId === 'string' && vacancyId ? vacancyId : undefined;
    const known = (Array.isArray(actions) ? actions.filter(isConsultantReplyAction) : []).filter(
      (action) => action !== 'letter' || vacancy !== undefined,
    );
    return [
      {
        messageId,
        actions: [...new Set(known)].slice(0, CONSULTANT_REPLY_MAX_ACTIONS),
        memoryIds: strings(memoryIds, CONSULTANT_REPLY_MAX_LINKS),
        ...(vacancy && known.includes('letter') ? { vacancyId: vacancy } : {}),
        corrections: readProposals(corrections),
        ...(typeof resumeFactId === 'string' && resumeFactId ? { resumeFactId } : {}),
        ...(typeof resumeRewordPlace === 'string' && resumeRewordPlace
          ? { resumeRewordPlace }
          : {}),
      },
    ];
  });
}

/** Записи под ответом: только те, что есть в снимке самого кандидата и не секретны. */
export function linkedRecords(
  extras: ConsultantReplyExtras,
  memory: readonly CandidateMemory[],
): CandidateMemory[] {
  const byId = new Map(memory.filter((item) => !item.sensitive).map((item) => [item.id, item]));
  return extras.memoryIds.flatMap((id) => byId.get(id) ?? []);
}
