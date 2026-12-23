import type { ParsedResume } from '../../src/features/workspace/resumeParser';
import type { ResumeDraft } from './resumeDraft';

type Place = ParsedResume['experience'][number];
type SavedPlaces = ResumeDraft['experience'];

/** Одно и то же место: компания и должность без учёта регистра и знаков. */
const placeKey = (place: { readonly employer?: string; readonly title?: string }) =>
  `${place.employer ?? ''}|${place.title ?? ''}`
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}|]+/gu, '');

/**
 * B868: повторный импорт площадки заменяет черновик целиком. Место, пришедшее без дат, берёт
 * сохранённый период того же места: молчание чтения о датах — не их отмена.
 */
export function withStoredPeriods(
  resume: ParsedResume,
  saved: SavedPlaces | undefined,
): ParsedResume {
  if (!saved?.length) return resume;
  const { places } = resume.experience.reduce<{ places: readonly Place[]; rest: SavedPlaces }>(
    ({ places, rest }, place) => {
      const at =
        place.startDate || place.endDate
          ? -1
          : rest.findIndex(
              // Без компании и должности место не опознать: чужой период не переносится.
              (old) =>
                old.startDate && (old.employer || old.title) && placeKey(old) === placeKey(place),
            );
      const old = rest[at];
      if (!old) return { places: [...places, place], rest };
      const { startDate, endDate, current } = old;
      return {
        places: [...places, { ...place, startDate, endDate, current }],
        rest: rest.filter((_saved, index) => index !== at),
      };
    },
    { places: [], rest: saved },
  );
  return { ...resume, experience: [...places] };
}
