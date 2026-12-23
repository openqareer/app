/**
 * How a city list names its place. The table keeps the label as a source published it,
 * and `max(place_label)` picks the lowercase spelling over the capitalized one, so the
 * page showed «new york city» (B912). The dictionary name wins; a city it does not know
 * gets ordinary capitals.
 */
import { CITY_NAMES } from '../../shared/locationGazetteer';

const PARTICLES: ReadonlySet<string> = new Set(['de', 'del', 'da', 'la', 'on', 'am', 'upon', 'of']);
const CYRILLIC_START = /^\p{Script=Cyrillic}/u;
/** `NYC`, `LA`: an all-capitals word this short is an abbreviation. */
const ABBREVIATION_LENGTH = 3;

function capitalized(city: string): string {
  const flat = city === city.toLowerCase() || city === city.toUpperCase();
  // «san Juan», «den Haag»: the published mix stays, only the first letter is raised.
  if (!flat) return city.charAt(0).toUpperCase() + city.slice(1);
  if (city.length <= ABBREVIATION_LENGTH && city === city.toUpperCase()) return city;
  return city
    .toLowerCase()
    .split(' ')
    .map((word, index) =>
      index > 0 && PARTICLES.has(word)
        ? word
        : word.replace(/(^|-)\p{L}/gu, (start) => start.toUpperCase()),
    )
    .join(' ');
}

export function placeDisplayName(slug: string, label: string): string {
  const [city = label, ...tail] = label.split(', ');
  // «Moscow, ID» is another town: it must not take the Russian name of Moscow.
  if (tail.length > 0) return [capitalized(city), ...tail].join(', ');
  if (CYRILLIC_START.test(label)) return label.charAt(0).toUpperCase() + label.slice(1);
  return (
    CITY_NAMES[label.toLowerCase()] ?? CITY_NAMES[slug.replaceAll('-', ' ')] ?? capitalized(label)
  );
}
