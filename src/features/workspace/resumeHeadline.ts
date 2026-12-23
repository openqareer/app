import { CITY_NAMES, RUSSIAN_CITY_DISTRICT } from '../../../shared/locationGazetteer';
import { ROLE_TITLE_WORDS } from './resumeParserConstants';

/** B811: что под именем — должность, город или ничего из этого. */

const CITIES = new Set([
  ...Object.keys(RUSSIAN_CITY_DISTRICT),
  ...Object.keys(CITY_NAMES),
  ...Object.values(CITY_NAMES).map((city) => city.toLocaleLowerCase('ru-RU')),
]);

/** Должности, с которых начинают: их нет в общем списке должностей. */
const ENTRY_ROLE_WORDS =
  /стаж[её]р|ассистент|помощник|бухгалтер|юрист|экономист|маркетолог|тестировщик|переводчик|оператор|продавец|консультант|преподаватель|учитель|врач|копирайтер|редактор|intern|trainee|assistant|designer|tester|teacher|accountant|lawyer/iu;

/** «Псков», «г. Великие Луки», «London, United Kingdom» — место, а не должность. */
function isPlaceLine(line: string): boolean {
  const first = line.split(/[,|•·]/u)[0]?.trim() ?? '';
  if (/^(?:г\.|город\s)\s*\p{Lu}/u.test(first)) return true;
  return CITIES.has(first.toLocaleLowerCase('ru-RU'));
}

/**
 * Без мест работы должностью идёт только то, что читается как должность: иначе под именем
 * студента ею становились город, вуз или факультет. С опытом должность может быть любой.
 */
export function readsAsHeadline(line: string, hasExperience: boolean): boolean {
  // Заголовок длиннее не бывает; длинную строку из файла дальше не разбираем.
  if (line.length >= 150 || isPlaceLine(line)) return false;
  return hasExperience || ROLE_TITLE_WORDS.test(line) || ENTRY_ROLE_WORDS.test(line);
}
