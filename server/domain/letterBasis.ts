import { createHash } from 'node:crypto';
import { latinEmployerNames, withLatinEmployerNames } from './letterLatinEmployers';
import { sharesQuantity } from './letterModelGate';

/** Что письмо может взять о кандидате: одно на все его вакансии. */
export interface CandidateLetterSource {
  /** Отпечаток профиля и условий целиком. */
  readonly profile: string;
  readonly name: string;
  readonly conditions: readonly string[];
  readonly lines: readonly string[];
  readonly lineKeys: ReadonlySet<string>;
  readonly statements: ReadonlyMap<string, string>;
  readonly employers: readonly string[];
}

/** Из чего письмо собирается сейчас. */
export interface LetterSource extends CandidateLetterSource {
  /** Отпечаток всего сразу: он прежний — сверять по частям нечего. */
  readonly mark: string;
  readonly vacancy: string;
}

/** На чём стоит написанное письмо (B952). Остальной профиль может меняться: письмо остаётся. */
export interface LetterBasis {
  readonly name: string;
  readonly vacancy: string;
  readonly conditions: readonly string[];
  readonly lines: readonly string[];
}

/** Короче — предлоги и частые слова. */
const MIN_WORD = 4;
const STEM = 5;
const MIN_COMMON_WORDS = 3;
const MIN_COMMON_SHARE = 0.6;

export const sourceHash = (text: string): string => createHash('sha256').update(text).digest('hex').slice(0, 16);

/** «- факт» в месте работы и тот же факт отдельной строкой — одно и то же. */
export const lineKey = (line: string): string => sourceHash(line.replace(/^- /u, '').trim());

function stems(text: string): Set<string> {
  const words = text.toLocaleLowerCase('ru-RU').match(/[\p{L}\p{N}]+/gu) ?? [];
  return new Set(words.filter((word) => word.length >= MIN_WORD).map((word) => word.slice(0, STEM)));
}

function retells(letter: ReadonlySet<string>, line: string): boolean {
  const own = [...stems(line)];
  const common = own.filter((stem) => letter.has(stem)).length;
  return common >= MIN_COMMON_WORDS && common / own.length >= MIN_COMMON_SHARE;
}

const isCyrillic = (text: string): boolean =>
  (text.match(/\p{Script=Cyrillic}/gu) ?? []).length > (text.match(/\p{Script=Latin}/gu) ?? []).length;

/** Письмо на другом языке, чем строка: по словам их не сверить, поэтому строка считается его основой. */
const isTranslated = (body: string, line: string): boolean =>
  /\p{L}/u.test(line) && isCyrillic(body) !== isCyrillic(line);

/** Условие в письме может стоять в другой форме: «готов к переезду» — «готова переехать». */
function namesCondition(body: string, words: ReadonlySet<string>, condition: string): boolean {
  return (
    isTranslated(body, condition) ||
    body.includes(condition.toLocaleLowerCase('ru-RU')) ||
    [...stems(condition)].some((stem) => words.has(stem))
  );
}

/** Строка места работы «## Должность | Компания | …», которое письмо называет. */
function namesPlace(body: string, line: string): boolean {
  const [title, employer] = line.slice(3).split(' | ');
  return [employer, title].some((part) => part && body.includes(part.toLocaleLowerCase('ru-RU')));
}

export function letterBasis(
  source: LetterSource,
  letter: { readonly body: string; readonly usedEvidenceIds: readonly string[] },
  vacancyTexts: readonly string[],
): LetterBasis {
  const body = letter.body.toLocaleLowerCase('ru-RU');
  const words = stems(letter.body);
  const latin = latinEmployerNames(source.employers, [...source.statements.values()]);
  const used = source.lines.filter((line) =>
    line.startsWith('## ')
      ? namesPlace(body, line) || namesPlace(body, withLatinEmployerNames(line, latin))
      : isTranslated(body, line) || sharesQuantity(letter.body, line, vacancyTexts) || retells(words, line),
  );
  const cited = letter.usedEvidenceIds.flatMap((id) => source.statements.get(id) ?? []);
  return {
    name: source.name,
    vacancy: source.vacancy,
    conditions: source.conditions
      .filter((condition) => namesCondition(body, words, condition))
      .map(sourceHash),
    lines: [...new Set([...used, ...cited].map(lineKey))],
  };
}

/** Всё, на чём стоит письмо, в профиле и вакансии на месте. */
export function basisHolds(basis: LetterBasis, source: LetterSource): boolean {
  if (basis.name !== source.name || basis.vacancy !== source.vacancy) return false;
  const conditions = new Set(source.conditions.map(sourceHash));
  return (
    basis.lines.every((line) => source.lineKeys.has(line)) &&
    basis.conditions.every((condition) => conditions.has(condition))
  );
}
