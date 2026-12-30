/**
 * B930: пакет правок профиля, который консультант собрал из рассказа кандидата.
 * Кандидат видит строки по разделам, правит или исключает любую и вносит всё одним нажатием.
 */
export const PROFILE_PACKAGE_STATUSES = [
  'preparing',
  'proposed',
  'applied',
  'dismissed',
  'reverted',
  'failed',
] as const;
export type ProfilePackageStatus = (typeof PROFILE_PACKAGE_STATUSES)[number];

export const PROFILE_PACKAGE_LINE_KINDS = [
  'about',
  'place',
  'result',
  'teamSize',
  'tools',
  'project',
  'skill',
  'wish',
  'remove',
] as const;
export type ProfilePackageLineKind = (typeof PROFILE_PACKAGE_LINE_KINDS)[number];

export interface ProfilePackageLineView {
  readonly id: string;
  readonly kind: ProfilePackageLineKind;
  /** Место работы или проект, к которому относится строка; пусто у «О себе» и навыков. */
  readonly group: string;
  readonly text: string;
  /** Что стоит в профиле сейчас, если строка заменяет текст или убирает запись. */
  readonly previous?: string;
  /** Строка с новым местом работы, без которой эту внести нельзя. */
  readonly dependsOn?: string;
  /** Даты нового места работы. */
  readonly period?: {
    readonly startDate?: string;
    readonly endDate?: string;
    readonly current?: boolean;
  };
  /** Строки прежних невнесённых пакетов, о том же: `пакет:строка`, ближайшая первой. */
  readonly continues?: readonly string[];
  /** Решение кандидата об этой строке из уже внесённого или отменённого пакета. */
  readonly kept?: { readonly off?: boolean; readonly text?: string };
}

/** Внесённая строка пакета в «Истории». */
export interface ProfilePackageWrittenLine {
  readonly kind: ProfilePackageLineKind;
  readonly group: string;
  readonly text: string;
}

/** Новое, которое не поместилось: в раздел или в сам пакет. */
export interface ProfilePackageNoRoom {
  readonly where: 'about' | 'project' | 'package';
  /** Проект, в описании которого нет места. */
  readonly group: string;
  readonly texts: readonly string[];
}

/** Просьба кандидата, которую карточка правок выполнить не может: словами самого кандидата. */
export interface ProfilePackageUndone {
  /** `place` — должность, название или даты места работы. */
  readonly where: 'place' | 'profile';
  readonly text: string;
}

export interface ProfilePackageView {
  readonly id: string;
  /** Реплика кандидата, из которой собран пакет. */
  readonly messageId: string;
  /** Все реплики рассказа, вошедшие в пакет. */
  readonly messageIds: readonly string[];
  readonly status: ProfilePackageStatus;
  readonly lines: readonly ProfilePackageLineView[];
  /** Вопрос консультанта: срок или число из рассказа спорит с профилем и в правки не вошло. */
  readonly clarify?: string;
  readonly noRoom?: readonly ProfilePackageNoRoom[];
  readonly undone?: readonly ProfilePackageUndone[];
  /** Сколько строк внесено; есть только у внесённого пакета. */
  readonly appliedCount?: number;
}

export const PROFILE_PACKAGE_MAX_LINES = 120;
export const PROFILE_PACKAGE_TEXT_MAX = 5_000;
export const PROFILE_PACKAGE_CLARIFY_MAX = 300;
/** Сколько вмещает «О себе» в профиле. */
export const PROFILE_ABOUT_MAX = 10_000;

export interface ProfilePackageDecision {
  readonly excluded: readonly string[];
  readonly edits: readonly { readonly id: string; readonly text: string }[];
}
