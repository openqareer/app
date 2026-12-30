import type { ProfilePackageUndone } from '../../shared/profilePackage';
import type { PackageLine } from './profilePackage';
import { sourceMark } from './profilePackageContinuity';
import type { PackageOutput } from './profilePackagePrompt';
import type { PackageRequest } from './profilePackageRequest';

const TEXT_CHARS = 200;
const TEXTS_MAX = 10;

/** «Исправь должность», «убери телефон»: просьба изменить то, что в профиле уже стоит. */
const EDIT =
  /(?<!(?:^|[^\p{L}])не\s+)(?<!\p{L})(?:исправь|поправь|измени|поменяй|замени|переименуй|убери|удали|сотри)(?:те)?(?!\p{L})|(?:^|[.,;:—]\s*|(?<!\p{L})(?:please|also|and|(?:can|could) you|(?:want|like|need) to)\s+)(?:correct|fix|change|rename|remove|delete|replace)(?!\p{L})/iu;
/** «Добавь телефон»: выполнена ли просьба, код не знает, поэтому верит модели. */
const ADD = /(?<!\p{L})(?:добавь|впиши|внеси|запиши|add|put)(?:те)?(?!\p{L})/iu;
/** Поля места работы: их карточка правок не меняет никогда. */
const PLACE_FIELD =
  /(?<!\p{L})(?:должност\p{L}*|дат[ауые]\p{L}*|переимену\p{L}*|названи\p{L}*\s+(?:компани|мест|организаци|работодател)\p{L}*|(?:job\s+)?title|start date|end date|dates|company name|rename)(?!\p{L})/iu;
const PROFILE_WORD =
  /(?<!\p{L})(?:профил\p{L}*|резюме|навык\p{L}*|телефон\p{L}*|почт\p{L}*|контакт\p{L}*|образовани\p{L}*|язык\p{L}*|сертификат\p{L}*|фамили\p{L}*|имя|profile|resume|skills?|phone|email|contacts?|education|languages?|certificates?|name)(?!\p{L})/iu;
const LETTER = /(?<!\p{L})(?:письм\p{L}*|отклик\p{L}*|сообщени\p{L}*|letter|message)(?!\p{L})/iu;

/** «Исправь дату: я пришёл в марте» модель иногда относит к чужому тексту. */
const OWN_VOICE =
  /(?<!\p{L})(?:я|мой|моя|моё|мою|мои|i|my|исправь|поправь|измени|поменяй|замени|убери|удали)(?!\p{L})/iu;

const clip = (text: string) =>
  text.length > TEXT_CHARS ? `${text.slice(0, TEXT_CHARS - 1).trimEnd()}…` : text;

/**
 * Просьбы, которые карточка правок не выполнила. Их называет модель, а прямые просьбы о профиле
 * ищет и код: промолчать о них консультант не может.
 */
export function undoneRequests(
  { sentences }: PackageRequest,
  output: PackageOutput,
  lines: readonly PackageLine[],
): ProfilePackageUndone[] {
  const own = sentences.filter(
    ({ key, text }) => !output.foreign.includes(key) || OWN_VOICE.test(text),
  );
  const named = new Set(output.undone.flatMap((key) => key.split(/[,\s]+/u)));
  const cited = new Set(lines.flatMap(({ source }) => source ?? []));
  const quotes = output.outdated.map(({ quote }) => quote.trim()).filter(Boolean);
  const removes = lines.some(
    ({ kind, replacesMemoryIds }) => kind === 'remove' || replacesMemoryIds,
  );
  return own
    .flatMap(({ key, text }): ProfilePackageUndone[] => {
      if (LETTER.test(text)) return [];
      if (!EDIT.test(text)) {
        const asked = ADD.test(text) && named.has(key) && !cited.has(sourceMark(text));
        return asked ? [{ where: 'profile', text: clip(text) }] : [];
      }
      if (PLACE_FIELD.test(text)) return [{ where: 'place', text: clip(text) }];
      const done =
        cited.has(sourceMark(text)) || removes || quotes.some((quote) => text.includes(quote));
      const left = named.has(key) || (PROFILE_WORD.test(text) && !done);
      return left ? [{ where: 'profile', text: clip(text) }] : [];
    })
    .slice(0, TEXTS_MAX);
}
