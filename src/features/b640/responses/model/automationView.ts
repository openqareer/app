import { AUTO_APPLY_DAY_LIMIT_MAX, AUTO_APPLY_PLATFORM_DAY_MAX } from '../../../../../shared/autoApply';
import { t } from '../../../../../shared/i18n/t';
import type { CandidateAutomationPlatform } from '../../../../../server/domain/candidateAutomation';
import type { CandidateAutomationSnapshot } from '../../../automation/automationApi';
import type { TariffQuotaSummary } from '../../../tariffs/tariffQuotaApi';

export type AutomationPlatform = CandidateAutomationPlatform;

export const platformLabel = (platform: AutomationPlatform): string => {
  if (platform === 'site') return t('Сайты работодателей');
  return platform === 'hh' ? 'hh.ru' : 'LinkedIn';
};

/** Формы работодателей заполняет приложение: выбор есть, только когда автоотклики уходят из него. */
export function platformChoice(snapshot: CandidateAutomationSnapshot): readonly AutomationPlatform[] {
  return snapshot.autoApply ? ['hh', 'linkedin', 'site'] : ['hh', 'linkedin'];
}

const REQUIRED_CONSENTS = ['drafts', 'send_after_approval', 'notifications'] as const;

export interface AutomationView {
  /** Строка видна всегда, когда настройки загрузились (B645: макет o01). */
  readonly visible: boolean;
  /** Согласия на черновики, отправку после одобрения и уведомления уже даны. */
  readonly consented: boolean;
  readonly on: boolean;
  readonly sentToday: number;
  readonly dayLimit: number;
  /** На тарифе нет автооткликов: лист зовёт на Max. */
  readonly needsPlan: boolean;
  /** Есть выбор «Письмо»: согласие на отправку сразу дано или автоотклики уходят из приложения. */
  readonly canSendAtOnce: boolean;
  /** Кандидат уже разрешил отправлять без одобрения каждого письма. */
  readonly automaticConsented: boolean;
  readonly consentKeys: readonly string[];
}

function activeConsents(snapshot: CandidateAutomationSnapshot): readonly string[] {
  return snapshot.consents
    .filter((consent) => consent.revokedAt === null)
    .map((consent) => consent.key);
}

export function dayLimitOf(snapshot: CandidateAutomationSnapshot): number {
  const limits = snapshot.schedule.dailyLimits;
  return snapshot.settings.rules.platforms.reduce(
    (total, platform) => total + (limits[platform] ?? 0),
    0,
  );
}

export function buildAutomationView(
  snapshot: CandidateAutomationSnapshot,
  quotas: TariffQuotaSummary | null,
  now: Date = new Date(),
): AutomationView {
  const consentKeys = activeConsents(snapshot);
  const consented = REQUIRED_CONSENTS.every((key) => consentKeys.includes(key));
  const pausedUntil = snapshot.settings.pausedUntil;
  const paused = pausedUntil !== null && new Date(pausedUntil).getTime() > now.getTime();
  const quota = quotas?.quotas.find((item) => item.key === 'auto_applications');
  return {
    visible: true,
    consented,
    on: snapshot.settings.enabled && !paused && !snapshot.schedulerRuntime.emergencyPaused,
    sentToday: snapshot.deliveryStats?.sentToday ?? 0,
    dayLimit: dayLimitOf(snapshot),
    needsPlan: quotas !== null && !quotas.unlimited && (quota?.limit ?? 0) === 0,
    canSendAtOnce: consentKeys.includes('automatic_submission') || Boolean(snapshot.autoApply),
    automaticConsented: consentKeys.includes('automatic_submission'),
    consentKeys,
  };
}

/** Больше этого в день правило не отправит: у LinkedIn свой, меньший предел. */
export function dayLimitMax(platforms: readonly AutomationPlatform[]): number {
  const total = platforms.reduce((sum, platform) => sum + AUTO_APPLY_PLATFORM_DAY_MAX[platform], 0);
  return Math.min(AUTO_APPLY_DAY_LIMIT_MAX, total);
}

/**
 * Делит общий дневной лимит между выбранными площадками поровну, остаток — первой; что не
 * помещается в предел одной площадки, достаётся другой.
 */
export function splitDayLimit(
  total: number,
  platforms: readonly AutomationPlatform[],
  current: Readonly<Record<AutomationPlatform, number>>,
): Record<AutomationPlatform, number> {
  if (platforms.length === 0) return { ...current };
  const base = Math.floor(total / platforms.length);
  const extra = total - base * platforms.length;
  const shares = platforms.map((platform, index) => ({
    platform,
    share: Math.min(base + (index < extra ? 1 : 0), AUTO_APPLY_PLATFORM_DAY_MAX[platform]),
  }));
  return shares.reduce<Record<AutomationPlatform, number>>((acc, { platform, share }) => {
    const rest = shares.reduce((sum, item) => sum + (item.platform === platform ? 0 : item.share), 0);
    const room = Math.min(total - rest, AUTO_APPLY_PLATFORM_DAY_MAX[platform]);
    return { ...acc, [platform]: Math.max(share, room) };
  }, { ...current });
}

/** Сколько дней паузы до выбранной даты включительно; null — дата не подходит. */
export function pauseDays(until: string, now: Date = new Date()): number | null {
  const end = new Date(`${until}T23:59:59`);
  if (Number.isNaN(end.getTime())) return null;
  const days = Math.ceil((end.getTime() - now.getTime()) / 86_400_000);
  return days >= 1 && days <= 365 ? days : null;
}

/** Согласия, которых не хватает для выбранного режима письма. */
export function missingConsents(view: AutomationView, atOnce: boolean): readonly string[] {
  return [
    ...(view.consented ? [] : REQUIRED_CONSENTS),
    ...(atOnce && !view.automaticConsented ? ['automatic_submission'] : []),
  ];
}

/** Согласия первого включения; null — они уже есть или кандидат не отметил. */
export function consentsToGrant(
  view: AutomationView,
  accepted: boolean,
  atOnce = false,
): readonly string[] | null {
  return view.consented || !accepted ? null : missingConsents(view, atOnce);
}
