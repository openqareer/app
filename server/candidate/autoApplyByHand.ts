import type { VacancyFacts } from '../domain/vacancyKeys';
import type { SqliteCandidateActionRepository } from './sqliteCandidateActionRepository';

/** Чем кончилась просьба кандидата отправить форму самому: `sent` — ушёл раньше, `unknown` — мог уйти. */
export type ByHandTake = 'taken' | 'running' | 'sent' | 'unknown';

/** Где и какую вакансию отправляет кандидат: по ней узнаётся её двойник в очереди. */
export type ByHandPosting = Omit<VacancyFacts, 'clusterId'> & {
  readonly platform?: 'linkedin' | 'site';
};

const UNCONFIRMED = 'no_confirmation';

/**
 * B922: кандидат отправляет форму работодателя или LinkedIn сам. Запись ставится до нажатия, поэтому потерянный
 * исход виден и на другом компьютере, а автоотклик эту вакансию больше не берёт. Снимается она,
 * только когда точно известно, что отклик не ушёл.
 */
export class ByHandRecords {
  constructor(private readonly actions: SqliteCandidateActionRepository) {}

  private readonly idOf = (candidateId: string, clusterId: string) => `by-hand:${candidateId}:${clusterId}`;

  /** Что известно о прежней отправке; `null` — её не было. */
  earlier(candidateId: string, clusterId: string): 'sent' | 'unknown' | null {
    const receipt = this.actions.getReceipt(candidateId, this.idOf(candidateId, clusterId));
    if (!receipt) return null;
    return receipt.status === 'delivered' ? 'sent' : 'unknown';
  }

  /** Форму LinkedIn кандидат заполняет и отправляет двумя нажатиями: второе — не повтор. */
  isAsked(candidateId: string, clusterId: string, platform?: 'linkedin' | 'site'): boolean {
    const receipt = this.actions.getReceipt(candidateId, this.idOf(candidateId, clusterId));
    return receipt !== null && !(platform === 'linkedin' && receipt.platform === 'linkedin');
  }

  start(
    candidateId: string,
    clusterId: string,
    now: Date,
    platform: 'linkedin' | 'site' = 'site',
  ): void {
    if (this.earlier(candidateId, clusterId)) return;
    const id = this.idOf(candidateId, clusterId);
    this.actions.recordReceipt({
      id,
      batchId: id,
      candidateId,
      platform,
      actionKind: platform === 'linkedin' ? 'linkedin_easy_apply' : 'site_apply',
      status: 'attempted',
      failureCode: UNCONFIRMED,
      executedAt: now.toISOString(),
    });
  }

  settle(candidateId: string, clusterId: string, isSent: boolean, now: Date): void {
    const id = this.idOf(candidateId, clusterId);
    if (isSent) this.actions.confirmAttemptedReceipt(candidateId, id, UNCONFIRMED, now.toISOString());
    else this.actions.discardAttemptedReceipt(candidateId, id);
  }
}
