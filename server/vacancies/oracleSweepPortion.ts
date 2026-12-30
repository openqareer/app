import type { DatabaseSync } from 'node:sqlite';

import { ASK_IDS, type OracleCards } from './oracleSweepCards';
import { portionRows, type QueuedRow, type Verdict } from './oracleSweepStore';

/**
 * Порции снятия (B911, оркестратор 25.12): по 50 вакансий с часом между ними до 200, только днём
 * по Москве; через час порция переспрашивается, и открытая или много неясных останавливает обход.
 */
export const PORTION = 50;
/** До этого числа снятых идут порции с переспросом и берутся обе группы списков. */
export const PORTIONED_UNTIL = 200;
export const PORTION_REST_MS = 60 * 60_000;
/** Номера порций после 200 снятых: ступень предела; без пауз и переспроса. */
export const STAGE_PORTION = 1_000_000;
const UNCLEAR_ALLOWED = 10;
const MSK_MS = 3 * 60 * 60_000;
const DAY_FROM = 9;
const DAY_TO = 21;
const CHECK_LANES = 5;

/** 09:00–21:00 МСК, от часового пояса сервера не зависит. */
export function inRemovalWindow(nowMs: number): boolean {
  const hour = new Date(nowMs + MSK_MS).getUTCHours();
  return hour >= DAY_FROM && hour < DAY_TO;
}

export interface CheckResult {
  readonly passed: boolean;
  readonly open: readonly string[];
  readonly unclear: readonly string[];
}

/** Переспрашивает порцию частями по узлам; ответы держит в памяти, перезапуск начинает заново. */
export class PortionCheck {
  private portion = 0;
  private readonly answers = new Map<string, Verdict>();

  constructor(
    private readonly database: DatabaseSync,
    private readonly cards: OracleCards,
  ) {}

  /** `undefined` — ещё не все спрошены. */
  async step(portion: number): Promise<CheckResult | undefined> {
    if (this.portion !== portion) {
      this.portion = portion;
      this.answers.clear();
    }
    const rows = portionRows(this.database, portion);
    const key = (row: QueuedRow) => `${row.node}:${row.number}`;
    const nodes = new Map<string, QueuedRow[]>();
    for (const row of rows) {
      if (!this.answers.has(key(row))) nodes.set(row.node, [...(nodes.get(row.node) ?? []), row]);
    }
    const ready = [...nodes].filter(([node]) => !this.cards.resting(node)).slice(0, CHECK_LANES);
    await Promise.all(
      ready.map(async ([node, own]) => {
        const numbers = [...new Set(own.map((row) => row.number))].slice(0, ASK_IDS);
        const asked = own.filter((row) => numbers.includes(row.number));
        const { verdicts } = await this.cards.judge(node, numbers, asked);
        for (const [number, verdict] of verdicts) this.answers.set(`${node}:${number}`, verdict);
      }),
    );
    if (rows.some((row) => !this.answers.has(key(row)))) return undefined;
    const keys = [...new Set(rows.map(key))];
    const open = keys.filter((item) => this.answers.get(item) === 'open');
    const unclear = keys.filter((item) => this.answers.get(item) === 'unclear');
    this.portion = 0;
    return { passed: open.length === 0 && unclear.length <= UNCLEAR_ALLOWED, open, unclear };
  }
}
