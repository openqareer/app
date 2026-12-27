/** B942: отклик без ответа дольше этого срока уходит в сводную строку и в архив разом. */
export const SILENT_DAYS = 14;

interface SilentFacts {
  readonly stage: string;
  readonly followUp?: { readonly urgency: string; readonly daysSinceContact: number } | null;
  readonly nearestInterview?: unknown;
  readonly companyWrote?: boolean;
}

/** Отправлен, `days` дней и дольше без ответа, интервью не назначено. */
export function isSilentResponse(application: SilentFacts, days: number = SILENT_DAYS): boolean {
  return (
    application.stage === 'applied' &&
    application.followUp?.urgency === 'stale' &&
    application.followUp.daysSinceContact >= days &&
    !application.nearestInterview &&
    !application.companyWrote
  );
}
