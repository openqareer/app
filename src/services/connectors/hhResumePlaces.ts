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

/**
 * Показанные на странице — это первые места в данных (внутри карточки компании порядок свой),
 * а меньше трёх свернуться не могли. Не сошлось хоть одно — данным верить нельзя.
 */
function showsHead(shown: readonly ParsedResumeExperience[], stated: readonly StatedPlace[]) {
  const counted =
    shown.length < HH_PLACES_SHOWN ? stated.length === shown.length : stated.length >= shown.length;
  if (!counted) return false;
  const left = shown.reduce<readonly StatedPlace[] | undefined>(
    (rest, place) => {
      const at = rest?.findIndex((candidate) => samePlace(place, candidate)) ?? -1;
      return at < 0 ? undefined : rest?.filter((_candidate, index) => index !== at);
    },
    stated.slice(0, shown.length),
  );
  return left !== undefined;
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
  const stated = statedPlaces(html);
  // Нет данных или они не о том, что на странице: молча считать показанное всем нельзя.
  if (!stated || !showsHead(shown, stated)) return { experience: shown, complete: false };
  const russian = shown.some((place) => /[а-яё]/iu.test(place.startDate ?? ''));
  const hidden = stated.slice(shown.length).map((place) => toExperience(place, russian));
  return { experience: [...shown, ...hidden], complete: true };
}

/**
 * Место работы в тексте для сервера: период, компания, должность, дела пунктами. Только так сервер
 * читает периоды; строку описания с годами без пункта он принял бы за новое место.
 */
export function hhPlaceText(place: ParsedResumeExperience): string {
  const ongoing = /[а-яё]/iu.test(place.startDate ?? '') ? 'настоящее время' : 'present';
  const end = place.current ? ongoing : place.endDate;
  const bullets = place.responsibilities
    .flatMap((text) => text.split('\n'))
    .map((line) => line.trim().replace(/^[•·▪-]\s*/u, ''))
    .filter(Boolean)
    .map((line) => `• ${line}`);
  return [place.startDate && end ? `${place.startDate} — ${end}` : '', place.employer, place.title, ...bullets]
    .filter(Boolean)
    .join('\n');
}
