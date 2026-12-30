import type { UnifiedVacancy, VacancyCluster } from '../domain/unifiedVacancy';
import { textRecordIdOf } from './catalogTextRecord';
import {
  compareWork,
  workBodyOf,
  type SameWorkMode,
  type WorkBody,
  type WorkVerdict,
} from './sameWork';
import { prepareCluster, type PreparedVacancy } from './vacancyDeduplicator';

/** Правило «та же работа» для приёма; без него приём сводит по похожему названию, как раньше. */
export interface SameWorkGate {
  readonly mode: Exclude<SameWorkMode, 'off'>;
  /** Запись пула с полным текстом. */
  readonly record: (id: string) => UnifiedVacancy | undefined;
}

/** Столько карточек сверяется текстом на одну запись: у сетей их сотни с одним названием. */
export const MAX_TEXT_CHECKS = 10;
/** Строк об отказах на партию; итог партии пишется всегда. */
const MAX_REFUSAL_LINES = 20;

const log = (event: string, context: Record<string, unknown>): void =>
  console.info(JSON.stringify({ event, ...context }));

/** Решения одной партии: тексты читаются по одному разу, итог уходит в журнал. */
export class SameWorkIntake {
  private readonly bodies = new Map<string, WorkBody | undefined>();
  /** Пары, признанные одной работой, по карточке: в журнал идёт выбранная. */
  private readonly pairs = new Map<string, Record<string, unknown>>();
  private readonly verdicts = {
    same: 0,
    other_core: 0,
    other_schedule: 0,
    other_salary: 0,
    no_text: 0,
    other_text: 0,
  };
  private refusals = 0;
  private reads = 0;
  private joined = 0;
  private spentMs = 0;

  constructor(private readonly gate: SameWorkGate) {}

  get isOn(): boolean {
    return this.gate.mode === 'on';
  }

  /** Сверка одной записи с карточками. Карточка целиком читается, только если суть не разошлась. */
  judge(
    vacancy: UnifiedVacancy,
    prepared: PreparedVacancy,
  ): (other: PreparedVacancy, load: () => VacancyCluster | undefined) => WorkVerdict {
    let checks = 0;
    this.pairs.clear();
    return (other, load) => {
      if (other.core && other.core !== prepared.core) return 'other_core';
      const card = load();
      if (!card) return 'other_core';
      const startedAt = performance.now();
      let cardUrl = card.primaryUrl;
      const { verdict, overlap } = compareWork(
        {
          title: vacancy.title,
          core: prepared.core,
          body: () => this.bodyOf(vacancy.id, vacancy),
        },
        {
          title: card.canonicalTitle,
          core: prepareCluster(card).core,
          body: () => {
            checks += 1;
            if (checks > MAX_TEXT_CHECKS) return undefined;
            const body = this.bodyOf(textRecordIdOf(card));
            cardUrl = body?.url ?? cardUrl;
            return body;
          },
        },
      );
      this.spentMs += performance.now() - startedAt;
      if (verdict === 'same')
        this.pairs.set(card.id, {
          vacancyId: vacancy.id,
          cardId: card.id,
          overlap: Math.round((overlap ?? 0) * 1000) / 1000,
          title: vacancy.title,
          cardTitle: card.canonicalTitle,
          url: vacancy.url,
          cardUrl,
        });
      return verdict;
    };
  }

  /** Что решено о записи, которую прежнее правило свело бы с карточкой `cardId`; `ownId` — своя. */
  settle(vacancyId: string, cardId: string, verdict: WorkVerdict, ownId?: string): void {
    this.verdicts[verdict] += 1;
    if (verdict === 'same') {
      this.logPair(ownId);
      return;
    }
    this.refusals += 1;
    if (this.refusals > MAX_REFUSAL_LINES) return;
    log('same_work_refused', { mode: this.gate.mode, vacancyId, cardId, verdict });
  }

  /** Текст пришёл позже, и карточка с одной записью нашла свою работу. */
  settleJoined(goneId: string, cardId: string): void {
    this.joined += 1;
    log('same_work_joined', { goneId, cardId });
    this.logPair(cardId);
  }

  /** Для ручной проверки пар: ссылки, названия и доля совпадения, без текстов. */
  private logPair(cardId: string | undefined): void {
    const pair = cardId === undefined ? undefined : this.pairs.get(cardId);
    // Нет пары — запись свела ссылка или дословный повтор, а не это правило.
    if (pair) log('same_work_pair', { mode: this.gate.mode, ...pair });
  }

  report(records: number): void {
    const judged = Object.values(this.verdicts).reduce((sum, count) => sum + count, 0);
    if (judged + this.joined === 0) return;
    log('same_work_batch', {
      mode: this.gate.mode,
      records,
      ...this.verdicts,
      joined: this.joined,
      textReads: this.reads,
      ms: Math.round(this.spentMs * 10) / 10,
    });
  }

  private bodyOf(id: string, own?: UnifiedVacancy): WorkBody | undefined {
    if (this.bodies.has(id)) return this.bodies.get(id);
    // Проекция сведения держит только начало описания, полный текст лежит в пуле.
    const isFull = Boolean(own?.fullDescription);
    if (!isFull) this.reads += 1;
    const record = isFull ? own : (this.gate.record(id) ?? own);
    const body = record && workBodyOf(record);
    this.bodies.set(id, body);
    return body;
  }
}
