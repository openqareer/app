import { z } from 'zod';
import { RESUME_TEMPLATES, type ResumeTemplate } from './resumeBuilder/model';

/** B785, o03: правка резюме под вакансию — пункт поднят выше под требование вакансии. */
export interface ResumeVacancyEdit {
  readonly id: string;
  /** Текст в резюме: из профиля или изменённый кандидатом. */
  readonly text: string;
  /** Требование вакансии, под которое пункт поднят. */
  readonly why: string;
  /** Кандидат отменил правку: пункт стоит на прежнем месте с прежним текстом. */
  readonly cancelled: boolean;
}

export type ResumeLang = 'ru' | 'en';

export interface ResumeEditChoices {
  readonly cancelled: readonly string[];
  readonly texts: Readonly<Record<string, string>>;
  /** Выбранный язык резюме; нет — язык профиля. */
  readonly lang?: ResumeLang;
  /** Переводы строк резюме: «язык:строка» → перевод. */
  readonly translations?: Readonly<Record<string, string>>;
  /** Шаблон файла этого отклика; не выбран — «Строгий» (B975). */
  readonly template?: ResumeTemplate;
  /** Файлы, выданные на отправку: отклик → версия резюме и её шаблон. */
  readonly issued?: Readonly<Record<string, IssuedResume>>;
}

/** Какой файл ушёл с откликом: имя снимка резюме и шаблон. */
export interface IssuedResume {
  readonly version: string;
  readonly template: ResumeTemplate;
}

export const DEFAULT_RESUME_TEMPLATE: ResumeTemplate = 'strict';

export const NO_EDIT_CHOICES: ResumeEditChoices = { cancelled: [], texts: {} };
export const RESUME_EDIT_TEXT_MAX = 400;

export const resumeEditDecisionSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('cancel'), id: z.string().min(1).max(400) }).strict(),
  z.object({ action: z.literal('restore'), id: z.string().min(1).max(400) }).strict(),
  z.object({ action: z.literal('template'), template: z.enum(RESUME_TEMPLATES) }).strict(),
  z.object({ action: z.literal('lang'), lang: z.enum(['ru', 'en']) }).strict(),
  z
    .object({
      action: z.literal('text'),
      id: z.string().min(1).max(400),
      text: z.string().trim().min(1).max(RESUME_EDIT_TEXT_MAX),
    })
    .strict(),
]);

/** Правки и язык резюме; `lang: null` — язык этому резюме не выбирают. */
export interface ResumeEditsState {
  readonly edits: readonly ResumeVacancyEdit[];
  readonly lang: ResumeLang | null;
  readonly template: ResumeTemplate;
}

export type ResumeEditDecision = z.infer<typeof resumeEditDecisionSchema>;
