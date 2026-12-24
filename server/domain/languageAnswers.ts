import { t } from '../../shared/i18n/t';
import type {
  QuestionnaireQuestion,
  QuestionnaireSuggestion,
} from '../../shared/applicationQuestionnaire';

/** B947: вопрос об уровне языка отвечается из раздела «Языки» профиля, и только из него. */
export interface LanguageFact {
  /** В черновике резюме название может быть ещё не заполнено. */
  readonly name?: string;
  readonly cefr?: string;
}

const LANGUAGES: readonly RegExp[] = [
  /english|англи[йи]/iu,
  /german|deutsch|немецк/iu,
  /french|français|французск/iu,
  /spanish|español|испанск/iu,
  /chinese|mandarin|китайск/iu,
];
const LEVELS: readonly string[] = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'];
/** Уровень в вопросе; буквы B и C могут набрать кириллицей. */
const ASKED = /(?<!\p{L})([ABCАВС])([12])(?!\p{L}|\d)/iu;
const LATIN: Readonly<Record<string, string>> = { А: 'A', В: 'B', С: 'C' };
const WHICH_LEVEL = /как(ой|им|ым).*уров|уровень .*\?|what.*level|level of/iu;
/** «Ниже B2?» и «below B2»: «Да» здесь значило бы обратное. */
const BELOW = /(?<!не )ниже|below/iu;

function askedLevel(text: string): string | null {
  const found = ASKED.exec(text);
  if (!found) return null;
  const letter = found[1]!.toUpperCase();
  return `${LATIN[letter] ?? letter}${found[2]}`;
}

/** «Да», только когда уровень профиля не ниже спрошенного; ниже или неизвестен — отвечает кандидат. */
function answerFor(text: string, level: string): string | undefined {
  if (BELOW.test(text)) return undefined;
  const asked = askedLevel(text);
  // Перечень уровней — это выбор из вариантов, а не порог.
  if (asked && (text.match(new RegExp(ASKED, 'giu'))?.length ?? 0) > 1) return level;
  if (asked) {
    if (LEVELS.indexOf(level) < LEVELS.indexOf(asked)) return undefined;
    return /\p{Script=Cyrillic}{3}/u.test(text) ? 'Да' : 'Yes';
  }
  return WHICH_LEVEL.test(text) ? level : undefined;
}

export function languageAnswers(
  questions: readonly QuestionnaireQuestion[],
  languages: readonly LanguageFact[],
): readonly QuestionnaireSuggestion[] {
  return questions.flatMap((question) => {
    if (question.kind !== 'text') return [];
    const asked = LANGUAGES.filter((language) => language.test(question.text));
    if (asked.length !== 1) return [];
    const known = languages.find((item) => asked[0]!.test(item.name ?? ''));
    const level = known?.cefr?.toUpperCase();
    if (!level || !LEVELS.includes(level)) return [];
    const text = answerFor(question.text, level);
    return text
      ? [{ questionId: question.id, text, source: t('Из раздела «Языки» вашего профиля') }]
      : [];
  });
}
