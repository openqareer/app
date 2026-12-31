import type {
  QuestionnaireAnswer,
  QuestionnaireQuestion,
} from '../../shared/applicationQuestionnaire';
import { questionTextKey } from './applicationQuestionnaire';

/**
 * Переносится только то, что не зависит от вакансии: срок выхода, языки, стаж, ссылки,
 * образование, можно ли писать в SMS («да» или «нет» кандидат выбрал сам). Всё прочее (согласия, право на работу, деньги, анкета о себе) спрашивается заново:
 * при автоотклике ответ уходит без просмотра.
 */
const PORTABLE =
  /notice period|start date|available to start|when (?:can|could) you (?:start|join)|years?\b.*\bexperience|experience\b.*\byears?|(?:level|proficiency|fluency).*(?:english|german|french|spanish|portuguese|russian)|(?:english|german|french|spanish|portuguese|russian).*(?:level|proficiency|fluency)|linkedin|github|portfolio|highest (?:level of )?(?:education|degree)|срок отработки|когда .*(?:приступить|выйти)|уровень .*(?:язык|английск|немецк)|сколько лет|стаж|образование|permission to text you/iu;

/** Уточнение к соседнему вопросу и всё, что привязано к компании, праву или согласию. */
const BOUND =
  /^(?:if|please (?:explain|specify|describe)|other)\b|^(?:если|уточните)|\b(?:our|this)\b|authori[sz]|right to work|work permit|visa|sponsor|relocat|consent|agree|acknowledg|certif|confirm|accept|privacy|personal data|salary|соглас|персональн|подтвержда|разрешени|гражданств|виз[аыу]|переезд|наш|эт(?:ой|у|ом) /iu;

/** Длиннее этого — уже не вопрос о факте, а заявление: в нём нужное слово стоит случайно. */
const PORTABLE_MAX_LENGTH = 120;

export interface EarlierForm {
  readonly questions: readonly QuestionnaireQuestion[];
  readonly answers: readonly QuestionnaireAnswer[];
}

const shapeOf = (question: QuestionnaireQuestion): string =>
  JSON.stringify([questionTextKey(question.text), question.kind, question.multiple === true]);

/** Формулировки, встречающиеся в форме один раз: у повтора не узнать, какой вопрос чей. */
function unique(questions: readonly QuestionnaireQuestion[]): readonly QuestionnaireQuestion[] {
  const keys = questions.map(shapeOf);
  return questions.filter(
    (_, index) => keys.indexOf(keys[index]) === keys.lastIndexOf(keys[index]),
  );
}

/** Выбранного варианта в этой форме может не быть: тогда вопрос спрашивается снова. */
const fits = (question: QuestionnaireQuestion, text: string): boolean =>
  question.kind !== 'choice' || text.split('\n').every((line) => question.options?.includes(line));

/**
 * Ответы, данные на ту же формулировку у других вакансий (`earlier` — от старых к новым).
 * Стёртый кандидатом ответ старшим не подменяется.
 */
export function recalledAnswers(
  questions: readonly QuestionnaireQuestion[],
  earlier: readonly EarlierForm[],
  saved: readonly QuestionnaireAnswer[],
): readonly QuestionnaireAnswer[] {
  const latest = new Map(
    earlier.flatMap((form) => {
      const byId = new Map(form.answers.map((answer) => [answer.questionId, answer.text]));
      return unique(form.questions).flatMap((question) => {
        const text = byId.get(question.id);
        return text === undefined ? [] : [[shapeOf(question), text] as const];
      });
    }),
  );
  const answered = new Set(saved.map((answer) => answer.questionId));
  return unique(questions).flatMap((question) => {
    const text = latest.get(shapeOf(question));
    const wording = questionTextKey(question.text);
    const isPortable =
      wording.length <= PORTABLE_MAX_LENGTH && PORTABLE.test(wording) && !BOUND.test(wording);
    if (answered.has(question.id) || !isPortable || !text?.trim() || !fits(question, text)) {
      return [];
    }
    return [{ questionId: question.id, text }];
  });
}
