import { asksToWait, type WorkdayDetailFetch } from './detailFetch';
import { oracleCard, oracleDetailUrl } from './freehire/oracleBulkDetail';
import { asArray, record, text } from './jsonVacancyRecord';
import type { SweepRow, Verdict } from './oracleSweepStore';

/** Ответы карточек Oracle для обхода (B911): контрольная, темп на узел, пауза по отказам. */
export const ASK_IDS = 48;
/** Не больше трёх запросов в минуту на узел. */
const REQUEST_REST_MS = 20_000;
const CONTROL_TTL_MS = 60 * 60_000;
const ERROR_WINDOW = 100;
const ERROR_LIMIT = 10;
const ERROR_PAUSE_MS = 60 * 60_000;
const ERROR_STRIKES = 3;

export interface Judged {
  readonly verdicts: Map<string, Verdict>;
  readonly sections: Map<string, string[]>;
}

export interface OracleCardsOptions {
  readonly fetchDetail: WorkdayDetailFetch;
  /** Все известные разделы узла, `origin|site`. */
  readonly sections?: (node: string) => readonly string[];
  readonly now: () => number;
}

const siteOf = (base: string): string => base.split('|')[1] ?? base;

export class OracleCards {
  private readonly restingNodes = new Map<string, number>();
  private readonly controls = new Map<string, { id: string; at: number }>();
  private recent: boolean[] = [];
  private strikes = 0;
  private pausedUntil = 0;

  constructor(private readonly options: OracleCardsOptions) {}

  resting(node: string): boolean {
    return (this.restingNodes.get(node) ?? 0) > this.options.now();
  }

  /** Отказов слишком много: спрашивать нельзя. */
  paused(): boolean {
    return this.strikes >= ERROR_STRIKES || this.options.now() < this.pausedUntil;
  }

  /**
   * «Закрыта» — только если «нет» ответили все разделы, где номер у нас лежит, и все остальные
   * известные разделы узла: вакансию старше 30 дней приём обратно уже не возьмёт.
   */
  async judge(
    node: string,
    numbers: readonly string[],
    rows: readonly SweepRow[],
  ): Promise<Judged> {
    const verdicts = new Map<string, Verdict>();
    const sections = new Map<string, string[]>();
    const bases = new Map<string, Map<string, string>>();
    const ids = new Map<string, string>();
    for (const row of rows) {
      const card = row.url ? oracleCard(row.url) : undefined;
      // Адрес не разобран: этот раздел спросить нечем, значит про вакансию ничего не известно.
      if (!card) verdicts.set(row.number, 'unclear');
      else {
        ids.set(row.number, card.id);
        bases.set(card.base, (bases.get(card.base) ?? new Map()).set(row.number, card.id));
      }
    }
    let requests = 0;
    const askAll = async (base: string, wanted: [string, string][], extra: boolean) => {
      for (let start = 0; start < wanted.length; start += ASK_IDS) {
        const chunk = wanted.slice(start, start + ASK_IDS);
        const answer = await this.ask(
          base,
          chunk.map(([, id]) => id),
        );
        requests += answer.requests;
        // В лишнем разделе без единой вакансии открытой нашей быть не может.
        if (extra && answer.empty) continue;
        for (const [number, id] of chunk) {
          if (!answer.present) verdicts.set(number, 'unclear');
          else if (answer.present.has(id)) verdicts.set(number, 'open');
          else sections.set(number, [...(sections.get(number) ?? []), siteOf(base)]);
        }
      }
    };
    const undecided = (from: Map<string, string>) =>
      [...from].filter(([number]) => !verdicts.has(number));
    for (const [base, own] of bases) await askAll(base, undecided(own), false);
    const known = new Set([...bases.keys()].map((base) => base.toLowerCase()));
    for (const base of this.options.sections?.(node) ?? []) {
      if (known.has(base.toLowerCase())) continue;
      known.add(base.toLowerCase());
      await askAll(base, undecided(ids), true);
    }
    for (const number of numbers) if (!verdicts.has(number)) verdicts.set(number, 'closed');
    this.restingNodes.set(node, this.options.now() + requests * REQUEST_REST_MS);
    return { verdicts, sections };
  }

  /** Живая карточка раздела из его списка. `empty` — список ответил и пуст. */
  private async control(base: string): Promise<{ id?: string; empty?: boolean; requests: number }> {
    const known = this.controls.get(base);
    if (known && this.options.now() - known.at < CONTROL_TTL_MS) {
      return { id: known.id, requests: 0 };
    }
    const [origin, site] = base.split('|');
    const body = await this.request(
      `${origin}/hcmRestApi/resources/latest/recruitingCEJobRequisitions` +
        `?onlyData=true&expand=requisitionList&finder=findReqs;siteNumber=${site},limit=1`,
    );
    const list = asArray(record(asArray(body?.items)?.[0]).requisitionList);
    const id = text(record(list?.[0]).Id);
    this.note(list !== undefined);
    if (!id) return { requests: 1, empty: list?.length === 0 };
    this.controls.set(base, { id, at: this.options.now() });
    return { id, requests: 1 };
  }

  private async ask(
    base: string,
    ids: readonly string[],
  ): Promise<{ present?: ReadonlySet<string>; empty?: boolean; requests: number }> {
    const control = await this.control(base);
    if (!control.id) return { requests: control.requests, empty: control.empty };
    const body = await this.request(oracleDetailUrl(base, [...new Set([control.id, ...ids])]));
    const cards = body && body.hasMore !== true ? asArray(body.items) : undefined;
    const present = new Set((cards ?? []).map((card) => text(record(card).Id)));
    const trusted = present.has(control.id);
    if (!trusted) this.controls.delete(base);
    this.note(trusted);
    return { ...(trusted ? { present } : {}), requests: control.requests + 1 };
  }

  /** `undefined` — ответа нет: 302 на чужую страницу, отказ, таймаут. */
  private async request(url: string): Promise<Record<string, unknown> | undefined> {
    try {
      const response = await this.options.fetchDetail(url, 'json');
      if (asksToWait(response, false) || response.status !== 200) return undefined;
      return record(response.payload);
    } catch {
      return undefined;
    }
  }

  private note(clear: boolean): void {
    this.recent = [...this.recent, clear].slice(-ERROR_WINDOW);
    if (this.recent.filter((ok) => !ok).length >= ERROR_LIMIT) {
      this.recent = [];
      this.strikes += 1;
      this.pausedUntil = this.options.now() + ERROR_PAUSE_MS;
    } else if (this.recent.length === ERROR_WINDOW) this.strikes = 0;
  }
}
