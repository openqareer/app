import { t } from '../../shared/i18n/t';
import { storedTextReader } from '../i18n/storedText';

/** Вопросы беседы о роли; в проверку записываются по-русски. */
export const dialogueQuestions = (): readonly string[] => [
  t('Какую часть работы в этой роли вы брали на себя?'),
  t('Какой результат вашей работы можно подтвердить наблюдаемым фактом или показателем?'),
  t('Какие ограничения, команда или решение повлияли на этот результат?'),
];

export const requirementPrompt = (skill: string): string =>
  t(
    'Расскажите о практической ситуации, в которой вы применяли требование «{skill}». Как вы выбрали действия, учли риски и проверили результат?',
    { skill },
  );

export const focusPrompt = (skill: string): string =>
  t(
    'Расскажите о практической ситуации, в которой вы применяли «{skill}». Как вы выбрали действия, учли риски и проверили результат?',
    { skill },
  );

export const notCheckedText = (): string => t('Навык ещё не проверен.');

export const skippedCaseText = (): string =>
  t('Кейс пропущен. Навык остался непроверенным; это не означает отсутствия опыта.');

export const otherRoleNote = (role: string, selected: string): string =>
  t(
    'Кейсы по вакансиям роли «{role}» из ваших гипотез; результат относится к выбранной роли «{selected}».',
    { role, selected },
  );

export const foreignVacancyNote = (vacancy: string, selected: string): string =>
  t(
    'Вакансия «{vacancy}» не относится к вашим ролям; кейсы по вакансиям выбранной роли «{selected}».',
    { vacancy, selected },
  );

export const lackingSkillText = (skill: string, count: string, needed: string): string =>
  t('Мало данных по {skill}: навык есть в {count} из нужных {needed} вакансий роли.', {
    skill,
    count,
    needed,
  });

const readText = storedTextReader([
  ...[0, 1, 2].map((index) => ({ say: () => dialogueQuestions()[index]! })),
  { names: ['skill'], say: ({ skill }) => requirementPrompt(skill ?? '') },
  { names: ['skill'], say: ({ skill }) => focusPrompt(skill ?? '') },
  { say: notCheckedText },
  { say: skippedCaseText },
  {
    names: ['role', 'selected'],
    say: ({ role, selected }) => otherRoleNote(role ?? '', selected ?? ''),
  },
  {
    names: ['vacancy', 'selected'],
    say: ({ vacancy, selected }) => foreignVacancyNote(vacancy ?? '', selected ?? ''),
  },
  {
    names: ['skill', 'count', 'needed'],
    say: ({ skill, count, needed }) => lackingSkillText(skill ?? '', count ?? '', needed ?? ''),
  },
]);

/** Поля проверки, где лежит текст openqareer. Ответы человека и названия навыков сюда не входят. */
const TEXT_FIELDS: ReadonlySet<string> = new Set([
  'dialogueQuestions',
  'explanation',
  'lackingNotes',
  'notes',
  'prompt',
  'roleNote',
]);

const readField = (value: unknown): unknown => {
  if (typeof value === 'string') return readText(value);
  return Array.isArray(value) ? value.map(readField) : roleSkillText(value);
};

/** Ответ о проверке навыков на языке читателя: в базе её тексты лежат по-русски. */
export function roleSkillText(payload: unknown): unknown {
  if (Array.isArray(payload)) return payload.map(roleSkillText);
  if (payload === null || typeof payload !== 'object') return payload;
  return Object.fromEntries(
    Object.entries(payload).map(([field, value]) => [
      field,
      TEXT_FIELDS.has(field) ? readField(value) : roleSkillText(value),
    ]),
  );
}
