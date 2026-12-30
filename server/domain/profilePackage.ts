import { z } from 'zod';
import {
  PROFILE_ABOUT_MAX,
  PROFILE_PACKAGE_CLARIFY_MAX,
  PROFILE_PACKAGE_LINE_KINDS,
  PROFILE_PACKAGE_MAX_LINES,
  PROFILE_PACKAGE_TEXT_MAX,
  type ProfilePackageLineView,
} from '../../shared/profilePackage';

/**
 * B930: пакет правок профиля из рассказа кандидата. Строка пакета — одна правка одного раздела;
 * `sourceFactIds` — записи беседы, из которых она взята. Сами слова кандидата остаются в его сообщениях.
 * Пакет их не хранит, поэтому удалённая беседа не оставляет копии.
 */
const text = z.string().max(PROFILE_PACKAGE_TEXT_MAX);
/** «О себе» бывает длиннее правки: прежний текст хранится целиком. */
const previousText = z.string().max(PROFILE_ABOUT_MAX);
const fieldsSchema = z
  .object({
    title: text.optional(),
    employer: text.optional(),
    startDate: text.optional(),
    endDate: text.optional(),
    current: z.boolean().optional(),
    name: text.optional(),
    url: text.optional(),
  })
  .strict();

const keptSchema = z.object({ off: z.boolean().optional(), text: text.optional() }).strict();

export const packageLineSchema = z
  .object({
    id: z.string().min(1).max(40),
    kind: z.enum(PROFILE_PACKAGE_LINE_KINDS),
    group: text,
    text,
    previous: previousText.optional(),
    dependsOn: z.string().max(40).optional(),
    /** Место профиля; у нового места — id строки `place` этого же пакета. */
    experienceId: z.string().max(120).optional(),
    /** Существующий проект, который строка обновляет. */
    projectId: z.string().max(120).optional(),
    /** Записи места, вместо которых встаёт строка (или которые убирает `remove`). */
    replacesMemoryIds: z.array(z.string().max(120)).max(20).optional(),
    fields: fieldsSchema.optional(),
    /** У «О себе»: `all` — весь текст, `paragraph` — абзац `previous`, `add` — новый абзац. */
    aboutMode: z.enum(['all', 'paragraph', 'add']).optional(),
    wishKind: z.enum(['preference', 'constraint']).optional(),
    sourceFactIds: z.array(z.string().max(120)).max(100),
    /** Метки фраз рассказа, на которых стоит строка: по ним её узнаёт следующий пакет. */
    source: z.array(z.string().max(40)).optional(),
    /** Текст консультанта, если кандидат внёс строку своими словами. */
    original: text.optional(),
    /** Строки прежних невнесённых пакетов, о том же: `пакет:строка`, ближайшая первой. */
    continues: z.array(z.string().max(120)).max(50).optional(),
    /** Что кандидат уже решил об этой строке в прежнем пакете. */
    kept: keptSchema.optional(),
  })
  .strict();

export type PackageLine = z.infer<typeof packageLineSchema>;
export type PackageLineFields = z.infer<typeof fieldsSchema>;

const noRoomSchema = z.object({
  where: z.enum(['about', 'project', 'package']),
  group: z.string(),
  texts: z.array(z.string().max(200)).max(40).readonly(),
});

const undoneSchema = z.object({
  where: z.enum(['place', 'profile']),
  text: z.string().max(200),
});

export const packageContentSchema = z
  .object({
    lines: z.array(packageLineSchema).max(PROFILE_PACKAGE_MAX_LINES),
    /** Сырые записи беседы без ценности для профиля: слабые места, обрывки. */
    droppedFactIds: z.array(z.string().max(120)).max(300),
    /** Реплики кандидата, из которых собран пакет: источник новых записей профиля. */
    messageIds: z.array(z.string().max(120)).max(500).default([]),
    /** Что уточнить у кандидата: срок из рассказа не сходится с датами. */
    clarify: z.string().max(PROFILE_PACKAGE_CLARIFY_MAX).optional(),
    /** Новое из рассказа, которому не хватило места: консультант говорит о нём в ответе. */
    noRoom: z.array(noRoomSchema).max(PROFILE_PACKAGE_MAX_LINES).optional(),
    /** Просьбы, которые правками не выполнить: консультант называет их в ответе. */
    undone: z.array(undoneSchema).max(10).optional(),
    /** Вопрос этого рассказа, на который кандидат уже ответил: второй раз его не задаём. */
    asked: z.string().max(PROFILE_PACKAGE_CLARIFY_MAX).optional(),
    /** Первая реплика после вопроса `asked`: ответ ищем начиная с неё. */
    answeredFrom: z.string().max(120).optional(),
    /** Факты исключённых строк: повторное внесение их тоже не снимает. */
    keptFactIds: z.array(z.string().max(120)).optional(),
    /** Исключённые при внесении: «Вернуть» показывает их снова, выключенными. */
    excludedLines: z.array(packageLineSchema).max(PROFILE_PACKAGE_MAX_LINES).optional(),
    /** Строки прежних пакетов, которые не повторились в новом рассказе. */
    pastLines: z.array(packageLineSchema).max(PROFILE_PACKAGE_MAX_LINES).optional(),
  })
  .strict();

export type PackageContent = z.infer<typeof packageContentSchema>;

/**
 * Чтение из базы: поля, которых эта версия не знает, отбрасываются. Пакет мог записать следующий
 * выпуск, а потом его откатили. Запись остаётся строгой.
 */
const storedLineSchema = packageLineSchema
  .extend({ fields: fieldsSchema.strip().optional(), kept: keptSchema.strip().optional() })
  .strip();
const storedLinesSchema = z.array(storedLineSchema).max(PROFILE_PACKAGE_MAX_LINES);
export const storedPackageContentSchema = packageContentSchema
  .extend({
    lines: storedLinesSchema,
    excludedLines: storedLinesSchema.optional(),
    pastLines: storedLinesSchema.optional(),
  })
  .strip();
/** Проверенный ответ модели: какие это реплики, она не знает. */
export type CheckedContent = Omit<PackageContent, 'messageIds' | 'asked'>;

export function packageLineView(line: PackageLine): ProfilePackageLineView {
  return {
    id: line.id,
    kind: line.kind,
    group: line.group,
    text: line.text,
    ...(line.previous ? { previous: line.previous } : {}),
    ...(line.dependsOn ? { dependsOn: line.dependsOn } : {}),
    ...(line.kind === 'place' ? periodOf(line.fields) : {}),
    ...(line.continues ? { continues: line.continues } : {}),
    ...(line.kept ? { kept: line.kept } : {}),
  };
}

/** Даты нового места кандидат видит до внесения: в тексте строки их нет. */
function periodOf(fields: PackageLineFields = {}): Pick<ProfilePackageLineView, 'period'> {
  const { startDate, endDate, current } = fields;
  if (!startDate && !endDate) return {};
  return {
    period: {
      ...(startDate ? { startDate } : {}),
      ...(endDate ? { endDate } : {}),
      ...(current ? { current } : {}),
    },
  };
}
