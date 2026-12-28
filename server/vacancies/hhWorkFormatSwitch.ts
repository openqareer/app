/**
 * B954: выключатель записи формата работы hh (`OPENQAREER_HH_WORK_FORMAT=off`). Выключенный
 * он не вызывает перезаписей ни в одну сторону: чтение берёт тот формат, что уже сохранён.
 */
import type { StatedWorkFormat } from '../../shared/workFormat';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { HH_SEARCH_SOURCE_ID } from './hhSearchState';

export function hhWorkFormatEnabled(env: NodeJS.ProcessEnv = process.env): boolean {
  return env.OPENQAREER_HH_WORK_FORMAT !== 'off';
}

/** Копия записи с этим форматом; `undefined` — без поля вовсе. */
export function withStatedFormat(
  vacancy: UnifiedVacancy,
  format: StatedWorkFormat | undefined,
): UnifiedVacancy {
  const { statedWorkFormat: _previous, ...provenance } = vacancy.provenance;
  return {
    ...vacancy,
    provenance: { ...provenance, ...(format ? { statedWorkFormat: format } : {}) },
  };
}

/** Улов при выключенной записи: у вакансий hh формат из пула вместо прочитанного. */
export function withHeldWorkFormats(
  vacancies: readonly UnifiedVacancy[],
  storedFormats: (ids: readonly string[]) => ReadonlyMap<string, StatedWorkFormat>,
): UnifiedVacancy[] {
  if (hhWorkFormatEnabled()) return [...vacancies];
  const fromHh = (vacancy: UnifiedVacancy) => vacancy.provenance.sourceId === HH_SEARCH_SOURCE_ID;
  const held = storedFormats(vacancies.filter(fromHh).map((vacancy) => vacancy.id));
  return vacancies.map((vacancy) =>
    fromHh(vacancy) ? withStatedFormat(vacancy, held.get(vacancy.id)) : vacancy,
  );
}
