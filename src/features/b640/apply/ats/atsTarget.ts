import type { ManualApplyReason } from '../../../../../shared/manualApply';
import type { ApplyChannel, ApplyTarget } from '../../../../../shared/applyTarget';
import { knownAtsForm, parseHttpsUrl, type AtsAddress } from '../../../../../shared/atsForm';

export type { AtsAddress };

/** Площадки со своим путём отклика: hh.ru из приложения, LinkedIn — своя очередь. */
const OWN_WAY: ReadonlySet<ApplyChannel> = new Set(['hh', 'linkedin']);
const REASONS: Partial<Record<ApplyChannel, ManualApplyReason>> = {
  workday: 'account_required',
  icims: 'account_required',
  email: 'email',
  telegram: 'telegram',
};
/** Каналы без формы работодателя: свой путь, контакт вместо формы, площадка с аккаунтом. */
const NO_FORM: ReadonlySet<ApplyChannel> = new Set([
  ...OWN_WAY,
  ...(Object.keys(REASONS) as ApplyChannel[]),
  'indeed',
  'board',
]);

/** Сайт компании на любом домене: чья там форма, приложение узнаёт по самой странице. */
function isEmployerSite({ channel, needsRedirect }: ApplyTarget): boolean {
  return !needsRedirect && !NO_FORM.has(channel);
}

function employerSiteAddress(target: ApplyTarget | null | undefined): AtsAddress | null {
  if (!target || !isEmployerSite(target)) return null;
  const url = parseHttpsUrl(target.formUrl);
  return url ? { url: url.href, host: url.hostname } : null;
}

/** Адрес формы: узнанной площадки (цель отклика, затем адрес вакансии) или сайта работодателя. */
export function atsAddressOf(
  target: ApplyTarget | null | undefined,
  url: string | null,
): AtsAddress | null {
  return knownAtsForm(target, url) ?? employerSiteAddress(target);
}

/**
 * Почему отклик отправляет сам кандидат (B787-4); `null` — у площадки свой путь. Нераскрытый
 * трекер тоже встаёт в очередь: там письмо, резюме и ссылка.
 */
export function ownSiteReason(target: ApplyTarget | null | undefined): ManualApplyReason | null {
  if (!target || OWN_WAY.has(target.channel)) return null;
  return REASONS[target.channel] ?? 'other';
}
