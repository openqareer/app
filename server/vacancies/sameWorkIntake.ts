import type { UnifiedVacancy, VacancyCluster } from '../domain/unifiedVacancy';
import { textRecordIdOf } from './catalogTextRecord';
import {
  compareWork,
  workBodyOf,
  type SameWorkMode,
  type WorkBody,
  type WorkVerdict,
} from './sameWork';
import type { PreparedVacancy } from './vacancyDeduplicator';
import { titleCore } from './vacancyTitleCore';

/** Правило «та же работа» для приёма; без него приём сводит по похожему названию, как раньше. */
export interface SameWorkGate {
  readonly mode: Exclude<SameWorkMode, 'off'>;
  /** Запись пула с полным текстом. */
  readonly record: (id: string) => UnifiedVacancy | undefined;
}

/** Столько карточек читается и сверяется на одну запись: у сетей их сотни с одним названием. */
export const MAX_CARD_CHECKS = 10;
/** Строк об отказах на партию; итог партии пишется всегда. */
const MAX_REFUSAL_LINES = 20;

/** `limit`: среди сверенных своей работы нет, а сверены не все. */
export type IntakeVerdict = WorkVerdict | 'limit';

/** `isRead`: карточка прочитана из базы, а не взята из партии. */
export type CardLoader = () => {
  readonly card: VacancyCluster | undefined;
  readonly isRead: boolean;
};

export interface RecordJudge {
  ask(cardId: string, other: PreparedVacancy, load: CardLoader): IntakeVerdict;
  isLimited(): boolean;
}

/** Из карточки помнится только нужное правилу: целиком она бывает на тысячи источников. */
interface CardBrief {
  readonly id: string;
  readonly title: string;
  readonly core: string | undefined;
  readonly textRecordId: string;
  readonly url: string;
}

const log = (event: string, context: Record<string, unknown>): void =>
  console.info(JSON.stringify({ event, ...context }));

/** Решения одной партии: тексты читаются по одному разу, итог уходит в журнал. */
export class SameWorkIntake {
  private readonly bodies = new Map<string, WorkBody | undefined>();
  private readonly cards = new Map<string, CardBrief | undefined>();
  /** Пары, признанные одной работой, по карточке: в журнал идёт выбранная. */
  private readonly pairs = new Map<string, Record<string, unknown>>();
  private readonly verdicts = {
    same: 0,
    other_core: 0,
    other_schedule: 0,
    other_salary: 0,
    no_text: 0,
    other_text: 0,
    limit: 0,
  };
  private refusals = 0;
  private reads = 0;
  private cardReads = 0;
  private joined = 0;
  private spentMs = 0;

  constructor(private readonly gate: SameWorkGate) {}

  get isOn(): boolean {
    return this.gate.mode === 'on';
  }

  /**
   * Сверка одной записи с карточками. Предел стоит до чтения: за ним карточка не читается. Один
   * вопрос о той же карточке берётся из памяти и предел не тратит.
   */
  judge(vacancy: UnifiedVacancy, prepared: PreparedVacancy): RecordJudge {
    const known = new Map<string, IntakeVerdict>();
    let checks = 0;
    let isLimited = false;
    this.pairs.clear();
    const decide = (cardId: string, load: CardLoader): IntakeVerdict => {
      if (checks >= MAX_CARD_CHECKS) {
        isLimited = true;
        return 'limit';
      }
      checks += 1;
      const startedAt = performance.now();
      const card = this.cardOf(cardId, load);
      const verdict = card ? this.compare(vacancy, prepared, card) : 'other_core';
      this.spentMs += performance.now() - startedAt;
      return verdict;
    };
    return {
      ask: (cardId, other, load) => {
        if (other.core && other.core !== prepared.core) return 'other_core';
        const verdict = known.get(cardId) ?? decide(cardId, load);
        known.set(cardId, verdict);
        return verdict;
      },
      isLimited: () => isLimited,
    };
  }

  /** Карточка изменилась в этой партии: прочитанное о ней устарело. */
  forget(cardId: string): void {
    this.cards.delete(cardId);
  }

  private cardOf(cardId: string, load: CardLoader): CardBrief | undefined {
    if (this.cards.has(cardId)) return this.cards.get(cardId);
    const { card, isRead } = load();
    if (isRead) this.cardReads += 1;
    const brief = card && {
      id: card.id,
      title: card.canonicalTitle,
      core: titleCore(card.canonicalTitle, card.canonicalLocation),
      textRecordId: textRecordIdOf(card),
      url: card.primaryUrl,
    };
    this.cards.set(cardId, brief);
    return brief;
  }

  private compare(
    vacancy: UnifiedVacancy,
    prepared: PreparedVacancy,
    card: CardBrief,
  ): WorkVerdict {
    const { verdict, overlap } = compareWork(
      {
        title: vacancy.title,
        core: prepared.core,
        body: () => this.bodyOf(vacancy.id, vacancy),
      },
      { title: card.title, core: card.core, body: () => this.bodyOf(card.textRecordId) },
    );
    if (verdict === 'same')
      this.pairs.set(card.id, {
        vacancyId: vacancy.id,
        cardId: card.id,
        overlap: Math.round((overlap ?? 0) * 1000) / 1000,
        title: vacancy.title,
        cardTitle: card.title,
        url: vacancy.url,
        cardUrl: this.bodyOf(card.textRecordId)?.url ?? card.url,
      });
    return verdict;
  }

  /** Что решено о записи, которую прежнее правило свело бы с карточкой `cardId`; `ownId` — своя. */
  settle(vacancyId: string, cardId: string, verdict: IntakeVerdict, ownId?: string): void {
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
      cardReads: this.cardReads,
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
