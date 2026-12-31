/**
 * B1012: на эти вопросы форм работодателей кандидат отвечает один раз в «Настроить», дальше их ставит
 * сервис. Нет ответа — отклик ждёт; «нет» работодателю сообщается только про SMS, остальное решает кандидат.
 */
export const FORM_ANSWER_KEYS = ['background', 'companyRules', 'arbitration', 'adult', 'sms'] as const;
export type FormAnswerKey = (typeof FORM_ANSWER_KEYS)[number];
export type FormAnswers = Readonly<Partial<Record<FormAnswerKey, boolean>>>;
