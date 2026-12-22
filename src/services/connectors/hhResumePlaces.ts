import type { ParsedResumeExperience } from '../../features/workspace/resumeParser';
import { HH_PLACES_SHOWN } from '../../../shared/hhCandidateSession';
import { hhQaBlocks, hhResumeExperienceCards } from './hhResumeCards';
import { decodeHtmlText } from './hhMarkup';
import { HH_MONTH_NAMES } from './hhMonths';

/**
 * B868: страница `hh.ru/resume/<id>` показывает первые три места, а раскрытия на ней нет.
 * Все места лежат в данных страницы; чтение сессии кладёт их элементом `oq-resume-places`
 * (`src-tauri/src/hh_page_state.rs`). Показанные места остаются как на странице, из данных
 * добавляются только недостающие.
 */
interface StatedPlace {
  readonly companyName: string;
  readonly position: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly description: string;
}

export interface HhResumeExperience {
  readonly experience: ParsedResumeExperience[];
  /** `false` — на странице могут быть не все места. */
  readonly complete: boolean;
}

const isStated = (value: unknown): value is StatedPlace =>
  typeof value === 'object' &&
  value !== null &&
  ['companyName', 'position', 'startDate', 'endDate', 'description'].every(
    (key) => typeof (value as Record<string, unknown>)[key] === 'string',
  );

function statedPlaces(html: string): StatedPlace[] | undefined {
  const block = hhQaBlocks(html, 'oq-resume-places')[0];
  if (block === undefined) return undefined;
  try {
    const encoded = decodeHtmlText(block.replace(/<[^>]*>/gu, '')).trim();
    const value: unknown = JSON.parse(decodeURIComponent(encoded));
    return Array.isArray(value) && value.every(isStated) ? value : undefined;
  } catch {
    return undefined;
  }
}

/** Пробелы, переносы и знаки на странице и в данных расходятся; буквы и цифры — нет. */
const letters = (value: string) => value.replace(/[^\p{L}\p{N}]+/gu, '').toLocaleLowerCase();

const samePlace = (shown: ParsedResumeExperience, stated: StatedPlace) =>
  letters(shown.employer ?? '') === letters(stated.companyName) &&
  letters(shown.title ?? '') === letters(stated.position) &&
  letters(shown.responsibilities.join('\n')) === letters(stated.description);

/** Данные без показанных мест; `undefined` — показанного места в данных нет, им верить нельзя. */
function hiddenPlaces(
  shown: readonly ParsedResumeExperience[],
  stated: readonly StatedPlace[],
): readonly StatedPlace[] | undefined {
  return shown.reduce<readonly StatedPlace[] | undefined>((rest, place) => {
    const at = rest?.findIndex((candidate) => samePlace(place, candidate)) ?? -1;
    return at < 0 ? undefined : rest?.filter((_candidate, index) => index !== at);
  }, stated);
}

/** «Июль 2016», как пишет сама страница: на русском или на английском. */
function monthOf(date: string, russian: boolean): string | undefined {
  const [year, month] = date.split('-');
  if (!year) return undefined;
  const names = HH_MONTH_NAMES[Number(month) - 1];
  const name = russian ? names?.[0] : names?.find((candidate) => /^[a-z]/u.test(candidate));
  return name ? `${name.charAt(0).toUpperCase()}${name.slice(1)} ${year}` : year;
}

function toExperience(place: StatedPlace, russian: boolean): ParsedResumeExperience {
  const description = place.description.trim();
  return {
    title: place.position.trim(),
    employer: place.companyName.trim(),
    startDate: monthOf(place.startDate, russian),
    endDate: monthOf(place.endDate, russian),
    current: !place.endDate,
    responsibilities: description ? [description] : [],
    achievements: [],
  };
}

export function hhResumeExperience(html: string): HhResumeExperience {
  const shown = hhResumeExperienceCards(html);
  // Свернуть меньше трёх мест странице нечего.
  const cards = hhQaBlocks(html, 'profile-experience-company-card').length;
  const unfolded = { experience: shown, complete: cards < HH_PLACES_SHOWN };
  const stated = shown.length > 0 ? statedPlaces(html) : undefined;
  const hidden = stated && hiddenPlaces(shown, stated);
  if (!hidden) return unfolded;
  const russian = shown.some((place) => /[а-яё]/iu.test(place.startDate ?? ''));
  return {
    experience: [...shown, ...hidden.map((place) => toExperience(place, russian))],
    complete: true,
  };
}
