import type { SqliteCandidateActionRepository } from './sqliteCandidateActionRepository';

/** Чем кончилась просьба кандидата отправить форму самому: `sent` — ушёл раньше, `unknown` — мог уйти. */
export type ByHandTake = 'taken' | 'running' | 'sent' | 'unknown';

const UNCONFIRMED = 'no_confirmation';

/**
 * B922: кандидат отправляет форму работодателя сам. Запись ставится до нажатия, поэтому потерянный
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

  start(candidateId: string, clusterId: string, now: Date): void {
    if (this.earlier(candidateId, clusterId)) return;
    const id = this.idOf(candidateId, clusterId);
    this.actions.recordReceipt({
      id,
      batchId: id,
      candidateId,
      platform: 'site',
      actionKind: 'site_apply',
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
