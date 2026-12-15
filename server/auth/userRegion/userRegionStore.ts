import type { DatabaseSync } from 'node:sqlite';
import type { RegionState, UserRegion } from '../../../shared/userRegionScale';

/**
 * B861: регион пользователя. Одна строка на кандидата, уходит вместе с ним (каскад), входит в
 * выгрузку «Скачать мои данные» (раздел account). Хранятся регион, вероятность, версия правила,
 * время расчёта и ключи сработавших признаков; сырых значений (IP, страна, домен, город) нет.
 */
const SCHEMA = `
CREATE TABLE IF NOT EXISTS user_region_assessments (
  candidate_id TEXT PRIMARY KEY REFERENCES candidates(id) ON DELETE CASCADE,
  region TEXT NOT NULL CHECK (region IN ('ru', 'eu')),
  probability_ru INTEGER NOT NULL CHECK (probability_ru BETWEEN 0 AND 100),
  rule_version TEXT NOT NULL,
  evaluated_at TEXT NOT NULL,
  region_since TEXT NOT NULL,
  fired TEXT NOT NULL,
  contested INTEGER NOT NULL CHECK (contested IN (0, 1)),
  pending_region TEXT CHECK (pending_region IS NULL OR pending_region IN ('ru', 'eu')),
  pending_since TEXT,
  pending_count INTEGER NOT NULL DEFAULT 0,
  pending_last_day TEXT
) STRICT;
`;

export function ensureUserRegionSchema(database: DatabaseSync): void {
  database.exec(SCHEMA);
}

export interface RegionAssessment {
  readonly region: UserRegion;
  readonly probabilityRu: number;
  readonly ruleVersion: string;
  readonly fired: readonly string[];
  readonly contested: boolean;
  readonly evaluatedAt: string;
  readonly state: RegionState;
}

export interface RegionSummary {
  readonly ru: number;
  readonly eu: number;
  readonly contested: number;
  readonly total: number;
}

interface Row {
  region: UserRegion;
  probability_ru: number;
  rule_version: string;
  evaluated_at: string;
  region_since: string;
  fired: string;
  contested: number;
  pending_region: UserRegion | null;
  pending_since: string | null;
  pending_count: number;
  pending_last_day: string | null;
}

function parseFired(value: string): string[] {
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((item): item is string => typeof item === 'string') : [];
  } catch {
    return [];
  }
}

export class SqliteUserRegionStore {
  constructor(private readonly database: DatabaseSync) {}

  read(candidateId: string): RegionAssessment | null {
    const row = this.database
      .prepare('SELECT * FROM user_region_assessments WHERE candidate_id = ?')
      .get(candidateId) as Row | undefined;
    if (!row) return null;
    return {
      region: row.region,
      probabilityRu: row.probability_ru,
      ruleVersion: row.rule_version,
      fired: parseFired(row.fired),
      contested: row.contested === 1,
      evaluatedAt: row.evaluated_at,
      state: {
        region: row.region,
        since: row.region_since,
        pendingRegion: row.pending_region,
        pendingSince: row.pending_since,
        pendingCount: row.pending_count,
        pendingLastDay: row.pending_last_day,
      },
    };
  }

  write(candidateId: string, assessment: RegionAssessment): void {
    const { state } = assessment;
    this.database
      .prepare(
        `INSERT INTO user_region_assessments
           (candidate_id, region, probability_ru, rule_version, evaluated_at, region_since, fired, contested,
            pending_region, pending_since, pending_count, pending_last_day)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(candidate_id) DO UPDATE SET
           region = excluded.region, probability_ru = excluded.probability_ru,
           rule_version = excluded.rule_version, evaluated_at = excluded.evaluated_at,
           region_since = excluded.region_since, fired = excluded.fired, contested = excluded.contested,
           pending_region = excluded.pending_region, pending_since = excluded.pending_since,
           pending_count = excluded.pending_count, pending_last_day = excluded.pending_last_day`,
      )
      .run(
        candidateId,
        assessment.region,
        assessment.probabilityRu,
        assessment.ruleVersion,
        assessment.evaluatedAt,
        state.since,
        JSON.stringify(assessment.fired),
        assessment.contested ? 1 : 0,
        state.pendingRegion,
        state.pendingSince,
        state.pendingCount,
        state.pendingLastDay,
      );
  }

  /** Только числа: сколько в ru, в eu и спорных. */
  summary(): RegionSummary {
    const row = this.database
      .prepare(
        `SELECT COALESCE(SUM(region = 'ru'), 0) AS ru, COALESCE(SUM(region = 'eu'), 0) AS eu,
                COALESCE(SUM(contested), 0) AS contested, COUNT(*) AS total
           FROM user_region_assessments`,
      )
      .get() as { ru: number; eu: number; contested: number; total: number };
    return { ru: row.ru, eu: row.eu, contested: row.contested, total: row.total };
  }

  /** Строка для выгрузки пользователя. */
  exportRow(candidateId: string): Record<string, unknown> | null {
    const item = this.read(candidateId);
    if (!item) return null;
    return {
      region: item.region,
      probabilityRu: item.probabilityRu,
      ruleVersion: item.ruleVersion,
      evaluatedAt: item.evaluatedAt,
      regionSince: item.state.since,
      signals: item.fired,
    };
  }
}
