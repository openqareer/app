import type { PackageLine } from './profilePackage';
import { sourceMark } from './profilePackageContinuity';
import { LINK, measuresOf, named } from './profilePackageMeasures';
import type { PackageOutput } from './profilePackagePrompt';
import type { PackageCardLine, PackageRequest } from './profilePackageRequest';
import { sentencesOf } from './profilePackageSources';
import { stems } from './textStems';

/**
 * Замена или отмена факта прежней карточки. Её называет модель: какой фрагмент какой правки, какими
 * словами дополнения и чем заменён. Код проверяет, что всё названное есть; сам он замену не угадывает.
 */
export interface Replaced {
  readonly key: string;
  /** Фрагмент прежней правки, который больше не верен. */
  readonly was: string;
  /** Строки, где стоит новое; пусто — кандидат факт отменил. */
  readonly by: readonly PackageLine[];
}

const plain = (text: string): string =>
  text
    .toLocaleLowerCase('ru')
    .replace(/ё/gu, 'е')
    .replace(/[^\p{L}\p{N}%]+/gu, ' ')
    .trim();

/** Стоит ли фрагмент в тексте целыми словами. */
export const contains = (text: string, part: string): boolean =>
  plain(part) !== '' && ` ${plain(text)} `.includes(` ${plain(part)} `);

export const addedSentences = ({ sentences, added = [] }: PackageRequest): string[] =>
  sentences.filter(({ key }) => added.includes(key)).map(({ text }) => text);

/** Стоит ли строка на словах дополнения. */
export function citesAdded(request: PackageRequest, line: PackageLine): boolean {
  return addedSentences(request).some((text) => line.source?.includes(sourceMark(text)));
}

/**
 * Слово, которым исправляют, обновляют или отменяют. Без него «позже обучил 5 пекарей» — новое дело,
 * даже если модель назвала его заменой: дубль человек уберёт, а пропажу не заметит.
 */
const CHANGE =
  /(?<!\p{L})(?:теперь|сейчас|уже|сегодня|стал[аои]?|не|нет|ни|вместо|точнее|вернее|верн(?:о|ый|ая)|правильн\p{L}*|на самом деле|оказал\p{L}*|ошиб\p{L}*|перепут\p{L}*|забуд\p{L}*|убер\p{L}*|удали\p{L}*|исправ\p{L}*|поправ\p{L}*|замени\p{L}*|обнови\p{L}*|отмен\p{L}*|now|currently|today|already|not|never|no|instead|rather|actually|wrong\p{L}*|mistake\p{L}*|mistook|correct\p{L}*|forget|remove|delete|replace|drop|updated?|anymore|became|\p{L}+n['’]t)(?!\p{L})/iu;

export function replacedIn(
  request: PackageRequest,
  output: PackageOutput,
  lines: readonly PackageLine[],
  textOf: (line: PackageLine) => string,
): Replaced[] {
  const { card = [] } = request;
  const added = addedSentences(request);
  return output.outdated.flatMap(({ key, was, quote, now }): Replaced[] => {
    const old = card.find((item) => item.key === key);
    if (!old || !contains(textOf(old.line), was) || !contains(added.join(' '), quote)) return [];
    const said = added.filter((text) => contains(text, quote) || contains(quote, text));
    if (!CHANGE.test([quote, ...said].join(' '))) return [];
    if (plain(now) === '') return [{ key, was, by: [] }];
    const by = lines.filter(
      (line) =>
        contains(line.text, now) || said.some((text) => line.source?.includes(sourceMark(text))),
    );
    // Новое названо, а в карточке его нет: прежний факт ещё нужен.
    return by.length > 0 ? [{ key, was, by }] : [];
  });
}

/** «Сайт» и «сайта» — одно слово. */
const sameStem = (left: string, right: string): boolean =>
  left === right ||
  (Math.min(left.length, right.length) >= 3 &&
    Math.abs(left.length - right.length) <= 2 &&
    (left.startsWith(right) || right.startsWith(left)));

const says = (known: readonly string[], stem: string): boolean =>
  LINK.test(stem) || known.some((word) => sameStem(word, stem));

/** Что из прежнего текста не сказано в новых: числа и слова. */
export function leftOf(text: string, now: readonly string[]): string[] {
  const facts = now.flatMap(measuresOf);
  const words = now.flatMap(stems);
  const numbers = measuresOf(text).filter((one) => !named(one, facts));
  const rest = (text.match(/\p{L}[\p{L}\d&+#-]*/gu) ?? []).filter((word) =>
    stems(word).some((stem) => !/\d/u.test(stem) && !says(words, stem)),
  );
  return [...new Set([...numbers.map(({ said }) => said), ...rest])];
}

/**
 * Названное заменённым или отменённым покрывает весь текст. Первое слово не в счёт: замену уже
 * назвала модель, а «сократил» она вправе написать как «ускорил»; город, срок и предмет стоят дальше.
 */
export function covers(replaced: readonly Replaced[], text: string): boolean {
  if (replaced.length === 0) return false;
  const [verb = ''] = text.match(/\p{L}+/u) ?? [];
  const now = replaced.flatMap(({ was, by }) => [was, ...by.map((line) => line.text)]);
  return leftOf(text, [verb, ...now]).length === 0;
}

/**
 * О каком прежнем тексте говорит замена: сама правка, а у «О себе» и проекта — и тот же фрагмент,
 * названный в строке места с той же фразы рассказа.
 */
export function replacedFor(
  request: PackageRequest,
  replaced: readonly Replaced[],
  { key, line }: PackageCardLine,
): Replaced[] {
  const summary = line.kind === 'about' || line.kind === 'project';
  const near = new Set(
    request.card
      ?.filter((item) => item.line.source?.some((mark) => line.source?.includes(mark)))
      .map((item) => item.key),
  );
  const text = line.kept?.text ?? line.text;
  return replaced.filter(
    (item) =>
      item.key === key ||
      (summary && near.has(item.key) && /\s/u.test(item.was.trim()) && contains(text, item.was)),
  );
}

/** Прежний текст без предложений, которые кандидат заменил или отменил. */
export function withoutReplaced(replaced: readonly Replaced[], text: string): string {
  return sentencesOf(text)
    .filter((said) => {
      const about = replaced.filter(({ was }) => contains(said, was) || contains(was, said));
      return covers(about, said);
    })
    .reduce((left, said) => left.replace(said, ''), text)
    .replace(/ {2,}/gu, ' ')
    .trim();
}

/** Предложения, которых в прежних текстах нет ни слово в слово, ни пересказом без нового числа. */
export function newSentences(text: string, earlier: readonly string[]): string[] {
  const known = earlier.join('\n');
  const [facts, words] = [measuresOf(known), stems(known)];
  return sentencesOf(text).filter(
    (said) =>
      !contains(known, said) &&
      (stems(said).some((stem) => !says(words, stem)) ||
        measuresOf(said).some((one) => !named(one, facts))),
  );
}
