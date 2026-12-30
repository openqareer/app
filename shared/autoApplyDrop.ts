/** B997: почему автоотклик снят без отправки. Выбор самого кандидата причиной не считается. */
export const AUTO_APPLY_DROP_REASONS = [
  'vacancy_closed',
  'vacancy_not_found',
  'role_mismatch',
  'place_mismatch',
  'place_unknown',
  'work_right',
  'external_apply',
] as const;
export type AutoApplyDropReason = (typeof AUTO_APPLY_DROP_REASONS)[number];

export interface AutoApplyDrop {
  readonly applicationId: string;
  readonly reason: AutoApplyDropReason;
  readonly at: string;
}

/** Откликаться больше некуда: строка сразу в «Архиве». */
export function isDeadDrop(reason: AutoApplyDropReason): boolean {
  return reason === 'vacancy_closed' || reason === 'vacancy_not_found';
}
