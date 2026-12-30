import type {
  QuestionnaireAnswer,
  QuestionnaireQuestion,
} from '../../shared/applicationQuestionnaire';
import { isCityQuestion } from './questionnaireProfileAnswers';
import { questionTextKey } from './applicationQuestionnaire';

/**
 * Что решается заново у каждой вакансии: согласия, право на работу и переезд, деньги,
 * мотивация, сведения о самом кандидате по желанию и вопрос «вы ИИ-агент?».
 */
const PER_VACANCY =
  /consent|agree|acknowledg|privacy|personal data|authori[sz]|right to work|work permit|visa|sponsor|relocat|commut|on-?site|hybrid|located|based in|salary|compensation|expect|\brate\b|why|motivat|interest|cover letter|message|tell us|describe|\b(?:this|our) (?:role|position|company|team|job|country|location|office)|\bai\b|artificial|gender|race|ethnic|veteran|disab|sexual|pronoun|worked (?:for|at)|applied|previously|refer|соглас|персональн|гражданств|разрешени|виз[аыу]|переезд|зарплат|доход|почему|расскажите|опишите|сопроводит|\bии\b|у нас|\bнаш|эт(?:ой|у) (?:вакансии|должност|компани|стран|город)/iu;

export interface EarlierForm {
  readonly questions: readonly QuestionnaireQuestion[];
  readonly answers: readonly QuestionnaireAnswer[];
}

const shapeOf = (question: QuestionnaireQuestion): string =>
  JSON.stringify([questionTextKey(question.text), question.kind, question.multiple === true]);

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
      return form.questions.flatMap((question) => {
        const text = byId.get(question.id);
        return text === undefined ? [] : [[shapeOf(question), text] as const];
      });
    }),
  );
  const answered = new Set(saved.map((answer) => answer.questionId));
  return questions.flatMap((question) => {
    const text = latest.get(shapeOf(question));
    const isAsked = answered.has(question.id) || PER_VACANCY.test(question.text);
    if (isAsked || isCityQuestion(question) || !text?.trim() || !fits(question, text)) return [];
    return [{ questionId: question.id, text }];
  });
}
