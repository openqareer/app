import { t } from '../../../../shared/i18n/t';
import {
  CAPABILITY_CONSENT_CURRENT_VERSION,
  type CandidateCapability,
  DEFAULT_ON_CAPABILITIES,
  isOlderConsent,
  strongestConsent,
} from '../../legal/capabilityConsents';

export interface ConsentRow {
  readonly capability: CandidateCapability;
  readonly title: string;
  /** Что разрешает согласие — одной строкой, как в макете N5. */
  readonly line: string;
  /** Отзыв стирает данные на сервере: вопрос и одна фраза для окна подтверждения. */
  readonly revokeWarning?: { readonly title: string; readonly text: string };
}

/** «Вы в поиске» (B263) — первая строка n05, как в макете; хранится отдельно от `me/consents`. */
export const SEARCH_CONSENT_ROW = {
  title: t('«Вы в поиске»'),
  line: t('Разрешает искать рекрутеров и тёплые пути'),
} as const;

/**
 * Согласия `me/consents` в порядке макета N5: «Цифровой след», затем согласия,
 * которых в макете нет, но у них есть механика (решение оркестратора 22.11).
 * `actions_on_behalf` назван по делу — «Отклики», чтобы не
 * повторять заголовок раздела «Действия от вашего имени» ниже.
 */
export const CONSENT_ROWS: readonly ConsentRow[] = [
  {
    capability: 'digital_footprint',
    title: t('Цифровой след'),
    line: t('Проверять, что о вас видно в открытом доступе'),
    // server/routes/capabilityConsentRoutes.ts: при отзыве удаляются проверки следа.
    revokeWarning: {
      title: t('Отозвать согласие на цифровой след?'),
      text: t('Сохранённые проверки и находки удалятся.'),
    },
  },
  {
    capability: 'profile_activity',
    title: t('Подключённый профиль'),
    line: t('Проверять, что данные профиля на площадке не устарели'),
  },
  {
    capability: 'actions_on_behalf',
    title: t('Отклики'),
    line: t('Отправлять отклики от вашего имени'),
  },
  {
    capability: 'connection_referrals',
    title: t('Связи для рекомендаций'),
    line: t('Показывать знакомого у вакансии и в «Хочу в компанию»'),
  },
  {
    capability: 'intro_broker',
    title: t('Посредник для других кандидатов'),
    line: t('Каждую просьбу о знакомстве вы подтверждаете сами'),
  },
];

interface ConsentState {
  readonly capability: CandidateCapability;
  readonly versionId: string;
  readonly revokedAt: string | null;
}

/** Что включено и в какой редакции. Связи и посредник без единой записи включены (C9). */
export function grantedVersions(
  consents: readonly ConsentState[],
): Partial<Record<CandidateCapability, string>> {
  const touched = new Set(consents.map((item) => item.capability));
  return Object.fromEntries([
    ...DEFAULT_ON_CAPABILITIES.filter((capability) => !touched.has(capability)).map(
      (capability) => [capability, CAPABILITY_CONSENT_CURRENT_VERSION[capability]],
    ),
    ...consents
      .filter((item) => item.revokedAt === null)
      .map(({ capability }) => [
        capability,
        strongestConsent(
          consents.filter((item) => item.capability === capability && item.revokedAt === null),
        )!.versionId,
      ]),
  ]);
}

/** Действует прежняя редакция: новую можно принять не отзывая. */
export function canRenewConsent(
  capability: CandidateCapability,
  versionId: string | undefined,
): boolean {
  return versionId !== undefined && isOlderConsent(capability, versionId);
}

/** Сколько согласий включено на n05; то же число показывает n00. */
export function countGranted(consents: readonly ConsentState[], searchConsent: boolean): number {
  const granted = grantedVersions(consents);
  return CONSENT_ROWS.filter((row) => granted[row.capability]).length + (searchConsent ? 1 : 0);
}

export interface AutomationState {
  readonly enabled: boolean;
  readonly pausedUntil: string | null;
  /** Аварийная остановка: её снимают в «Откликах», не здесь. */
  readonly emergencyPaused: boolean;
  /** B695: ждущие посты очереди LinkedIn; их напоминания останавливает та же пауза. */
  readonly scheduledPosts: number;
  /** Согласие на отклики прежнее: автоотклики по нему не уходят (B965). */
  readonly mandateOutdated?: boolean;
}

export interface AutomationLine {
  readonly text: string;
  /** Ни автооткликов, ни ждущих постов. */
  readonly off?: boolean;
  /** Что предложить в строке; `null` — останавливать нечего. */
  readonly action: 'stop' | 'resume' | null;
}

/** При прежнем согласии идут только публикации. */
function runningText({ enabled, scheduledPosts, mandateOutdated }: AutomationState): string {
  if (!enabled || !mandateOutdated) return t('идут');
  return scheduledPosts > 0
    ? t('публикации идут, автоотклики ждут обновления согласия')
    : t('автоотклики ждут обновления согласия');
}

/**
 * Строка «Автоотклики и публикации в LinkedIn»: идут, остановлены или выключены. Остановить есть что,
 * если включены автоотклики или в очереди LinkedIn ждут посты (B695).
 */
export function automationLine(state: AutomationState, now: Date = new Date()): AutomationLine {
  if (!state.enabled && state.scheduledPosts === 0) return { text: t('выключены'), off: true, action: null };
  const until = state.pausedUntil ? new Date(state.pausedUntil) : null;
  const paused = until !== null && until.getTime() > now.getTime();
  if (state.emergencyPaused) return { text: t('остановлены'), action: null };
  return paused ? { text: t('остановлены'), action: 'resume' } : { text: runningText(state), action: 'stop' };
}
