import type { UnifiedVacancy, VacancyCluster } from '../domain/unifiedVacancy';
import { textRecordIdOf } from './catalogTextRecord';
import { compareWork, triplesOf, type SameWorkMode, type WorkVerdict } from './sameWork';
import type { TextTriples } from './textOverlap';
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
  private readonly texts = new Map<string, TextTriples>();
  private readonly verdicts = {
    same: 0,
    other_core: 0,
    other_schedule: 0,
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
    return (other, load) => {
      if (other.core && other.core !== prepared.core) return 'other_core';
      const card = load();
      if (!card) return 'other_core';
      const startedAt = performance.now();
      const verdict = compareWork(
        {
          title: vacancy.title,
          core: prepared.core,
          triples: () => this.textOf(vacancy.id, vacancy),
        },
        {
          title: card.canonicalTitle,
          core: prepareCluster(card).core,
          triples: () => {
            checks += 1;
            return checks > MAX_TEXT_CHECKS ? undefined : this.textOf(textRecordIdOf(card));
          },
        },
      );
      this.spentMs += performance.now() - startedAt;
      return verdict;
    };
  }

  /** Что решено о записи, которую прежнее правило свело бы с карточкой `cardId`. */
  settle(vacancyId: string, cardId: string, verdict: WorkVerdict): void {
    this.verdicts[verdict] += 1;
    if (verdict === 'same') return;
    this.refusals += 1;
    if (this.refusals > MAX_REFUSAL_LINES) return;
    log('same_work_refused', { mode: this.gate.mode, vacancyId, cardId, verdict });
  }

  /** Текст пришёл позже, и карточка с одной записью нашла свою работу. */
  settleJoined(goneId: string, cardId: string): void {
    this.joined += 1;
    log('same_work_joined', { goneId, cardId });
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

  private textOf(id: string, own?: UnifiedVacancy): TextTriples {
    if (this.texts.has(id)) return this.texts.get(id);
    // Проекция сведения держит только начало описания, полный текст лежит в пуле.
    const isFull = Boolean(own?.fullDescription);
    if (!isFull) this.reads += 1;
    const triples = triplesOf(isFull ? own : (this.gate.record(id) ?? own));
    this.texts.set(id, triples);
    return triples;
  }
}
