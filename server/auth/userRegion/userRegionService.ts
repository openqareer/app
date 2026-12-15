import {
  decideRegionChange,
  scoreUserRegion,
  type RegionSignals,
} from '../../../shared/userRegionScale';
import type { SqliteUserRegionStore } from './userRegionStore';

/** Не чаще раза в сутки на пользователя, если не просили явно (после импорта резюме). */
export const REGION_MIN_INTERVAL_MS = 24 * 3_600_000;

export interface RegionEvaluation {
  readonly evaluated: boolean;
}

export interface UserRegionService {
  /** Пора ли считать: раз в сутки, либо явно. Дёшево, чтобы не собирать признаки зря. */
  due(candidateId: string, now?: string, force?: boolean): boolean;
  evaluate(
    candidateId: string,
    signals: RegionSignals,
    now?: string,
    options?: { readonly force?: boolean },
  ): Promise<RegionEvaluation>;
}

export interface UserRegionServiceOptions {
  readonly store: SqliteUserRegionStore;
  readonly onError?: (error: unknown) => void;
}

/**
 * B861: расчёт региона. На поведение для пользователя не влияет: любая ошибка гасится
 * (сообщается в журнал без значений признаков), вход и регистрация не ломаются.
 */
export function createUserRegionService(options: UserRegionServiceOptions): UserRegionService {
  const { store } = options;
  const due = (candidateId: string, now = new Date().toISOString(), force = false): boolean => {
    if (force) return true;
    const previous = store.read(candidateId);
    return !previous || Date.parse(now) - Date.parse(previous.evaluatedAt) >= REGION_MIN_INTERVAL_MS;
  };
  return {
    due,
    async evaluate(candidateId, signals, now = new Date().toISOString(), { force = false } = {}) {
      try {
        if (!due(candidateId, now, force)) return { evaluated: false };
        const previous = store.read(candidateId);
        const score = scoreUserRegion(signals);
        const state = decideRegionChange(previous?.state ?? null, score, now);
        store.write(candidateId, {
          region: state.region,
          probabilityRu: score.probabilityRu,
          ruleVersion: score.ruleVersion,
          fired: score.fired,
          contested: score.contested,
          evaluatedAt: now,
          state,
        });
        return { evaluated: true };
      } catch (error) {
        options.onError?.(error);
        return { evaluated: false };
      }
    },
  };
}
