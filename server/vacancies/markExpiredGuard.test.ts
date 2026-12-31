import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const SERVER = join(__dirname, '..');

/**
 * B911: `markExpired` только хоронит запись, карточка каталога остаётся в списках и счётчиках.
 * Снятие по ответу о вакансии идёт через `retireConfirmed`; прочие вызовы обязаны сами отцеплять
 * запись от карточки (`detachExpired`, `detachVacanciesByKeys`). Новый вызов — сначала сюда.
 */
const ALLOWED: Readonly<Record<string, number>> = {
  // Отцепляет вызывающий по `goneLinks`.
  'vacancies/unseenLinkCheck.ts': 1,
  // Объявление и вызов внутри `retireConfirmed`.
  'vacancies/sqliteVacancyPoolStore.ts': 1,
  'vacancies/memoryVacancyPoolStore.ts': 1,
  'vacancies/vacancyPoolStore.ts': 1,
  'vacancies/textFillOptions.ts': 1,
  // Узкий интерфейс; за ним стоит `retireConfirmed` (createTextBackfill).
  'vacancies/workdayDescriptions.ts': 1,
  'vacancies/closeEmptiedCards.ts': 2,
  // Каждый из восьми следом отцепляет запись.
  'vacancies/multiSourceVacancyEngine.ts': 8,
};

function sources(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /(?<!\.test)\.ts$/u.test(entry.name) ? [path] : [];
  });
}

describe('снятие записи не оставляет карточку в каталоге', () => {
  it('прямых вызовов markExpired не прибавилось', () => {
    const found = Object.fromEntries(
      sources(SERVER).flatMap((path) => {
        const calls = readFileSync(path, 'utf8')
          .split('\n')
          .filter((line) => /markExpired\(/u.test(line) && !line.trim().startsWith('*')).length;
        return calls ? [[relative(SERVER, path), calls]] : [];
      }),
    );

    expect(found).toEqual(ALLOWED);
  });
});
