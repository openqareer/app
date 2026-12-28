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

export type ResumeItemSection = 'experience' | 'projects' | 'skills' | 'certifications' | 'courses';
/** Название места проекта: как записано в профиле или как у места работы. */
export type ResumeProjectName = 'profile' | 'place';

export interface ResumeItemRef {
  readonly id: string;
  readonly text: string;
}

/** Строка резюме, которую кандидат может убрать или вернуть. */
export interface ResumeItem extends ResumeItemRef {
  readonly section: ResumeItemSection;
  readonly place?: { readonly id: string; readonly name: string };
  readonly names?: {
    readonly profile: string;
    readonly place: string;
    readonly chosen: ResumeProjectName;
  };
  /** Ушла, чтобы возвращённой строке хватило места. */
  readonly displaced?: true;
}

export interface ResumeCompositionState {
  /** Кандидат уже что-то убрал, вернул или переименовал: есть что отменить. */
  readonly changed: boolean;
  readonly included: readonly ResumeItem[];
  readonly left: readonly ResumeItem[];
}

/** Состав, закреплённый решениями кандидата. */
export interface ResumeComposition {
  readonly kept: readonly ResumeItemRef[];
  /** Возвращённое кандидатом: места другим не уступает. */
  readonly pinned: readonly ResumeItemRef[];
  readonly displaced: readonly ResumeItemRef[];
  /** Убранное кандидатом: строка с тем же текстом у другого места его не вернёт. */
  readonly removed: readonly ResumeItemRef[];
}

export interface ResumeEditChoices {
  readonly cancelled: readonly string[];
  readonly texts: Readonly<Record<string, string>>;
  /** Выбранный язык резюме; нет — язык профиля. */
  readonly lang?: ResumeLang;
  /** Переводы строк резюме: «язык:строка» → перевод. */
  readonly translations?: Readonly<Record<string, string>>;
  /** Шаблон файла этого отклика; не выбран — «Строгий» (B975). */
  readonly template?: ResumeTemplate;
  readonly composition?: ResumeComposition;
  readonly projectNames?: Readonly<Record<string, ResumeProjectName>>;
  /** Когда состав меняли последний раз: одобренное раньше ждёт нового одобрения. */
  readonly composedAt?: string;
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
  z.object({ action: z.literal('remove'), id: z.string().min(1).max(400) }).strict(),
  z.object({ action: z.literal('return'), id: z.string().min(1).max(400) }).strict(),
  z
    .object({
      action: z.literal('projectName'),
      id: z.string().min(1).max(400),
      name: z.enum(['profile', 'place']),
    })
    .strict(),
  z.object({ action: z.literal('reset') }).strict(),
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
  /** Что вошло в резюме под вакансию и что нет; у общего резюме этого нет. */
  readonly composition?: ResumeCompositionState;
}

export type ResumeEditDecision = z.infer<typeof resumeEditDecisionSchema>;
