import { t } from '../../shared/i18n/t';
import {
  candidateStatusTitle,
  TARGET_PROFESSION_MAX_LENGTH,
  type CandidateStatusId,
  type CandidateStatusPreview,
  type StatusChangeOption,
  type TodayStatusModule,
} from '../../shared/candidateStatus';

/** Статус вместе с профессией, которую кандидат назвал для «Меняю профессию». */
export interface StatusChoice {
  readonly status: CandidateStatusId;
  readonly targetProfession: string | null;
}

export interface StatusPreviewContext {
  readonly autoApplyPaused: boolean;
  /** B779: подборка раз в неделю уже включена. */
  readonly weeklySelection?: boolean;
}

/** Отметки кандидата в «Что можно поменять». */
export interface StatusChangeOptions {
  readonly pauseAutoApply?: boolean;
  /** B779: подборка в своей роли раз в неделю; нет поля — как было. */
  readonly weeklySelection?: boolean;
}

interface StatusEffects {
  /** Главное на «Сегодня» при этом статусе — оно же уходит с первого места при смене. */
  readonly todayLead: string;
  readonly career: string;
  readonly modules: readonly TodayStatusModule[];
}

/** Тексты собираются на каждый запрос: у каждого свой язык. */
const statusEffects = (): Readonly<Record<CandidateStatusId, StatusEffects>> => ({
  looking: {
    todayLead: t('Новые вакансии за неделю'),
    career: t('Цена вашей роли на рынке — в «Карьере»'),
    modules: [
      { key: 'weekly_vacancies', title: t('Новое за неделю') },
      { key: 'applications_summary', title: t('Ваши отклики') },
    ],
  },
  job_search: {
    todayLead: t('Следующее действие по откликам и интервью'),
    career: t('Роль поиска и соседние роли — в «Карьере»'),
    modules: [
      { key: 'next_action', title: t('Следующее действие') },
      { key: 'applications_summary', title: t('Ваши отклики') },
      { key: 'profile_question', title: t('Один вопрос о профиле') },
    ],
  },
  choosing_role: {
    todayLead: t('Роли по вашему опыту'),
    career: t('Сравнение ролей и проверка навыков — в «Карьере»'),
    modules: [
      { key: 'role_options', title: t('Роли по вашему опыту') },
      { key: 'role_vacancies', title: t('Вакансии по этой роли') },
    ],
  },
  changing_profession: {
    todayLead: t('Что подходит и чего не хватает'),
    career: t('Путь в профессию в «Карьере»'),
    modules: [
      { key: 'profession_fit', title: t('Что подходит и чего не хватает') },
      { key: 'profession_reason', title: t('Почему вы меняете профессию') },
      { key: 'profile_question', title: t('Один вопрос о профиле') },
      { key: 'applications_summary', title: t('Ваши отклики') },
    ],
  },
  working: {
    todayLead: t('План 30-60-90 и цели'),
    career: t('Рост в роли в «Карьере»'),
    modules: [
      { key: 'onboarding_plan', title: t('План на первые 90 дней') },
      { key: 'next_meeting', title: t('Ближайшая встреча') },
      { key: 'record_result', title: t('В профиль: результат') },
    ],
  },
});

/** Ничего не удаляется и не скрывается при любой смене статуса. */
const staysList = (): readonly string[] => [
  t('Ваши отклики и сохранённые вакансии'),
  t('Профиль, проверки навыков и история изменений'),
  t('Меню и все разделы'),
];

function sameChoice(from: StatusChoice, to: StatusChoice): boolean {
  return from.status === to.status && from.targetProfession === to.targetProfession;
}

function appearsFor(to: StatusChoice): readonly string[] {
  const effects = statusEffects()[to.status];
  const base = [t('{lead} — на «Сегодня»', { lead: effects.todayLead }), effects.career];
  return to.status === 'changing_profession'
    ? [...base, to.targetProfession
? t('Вакансии новой профессии: {profession}', { profession: to.targetProfession })
: t('Вакансии новой профессии')]
    : base;
}

function optionsFor(
  to: StatusChoice,
  context: StatusPreviewContext,
): readonly StatusChangeOption[] {
  const weekly: StatusChangeOption = {
    key: 'weeklySelection',
    label: t('Присылать подборку в своей роли раз в неделю'),
    checked: context.weeklySelection === true,
  };
  if (context.autoApplyPaused) return [weekly];
  return [
    { key: 'pauseAutoApply', label: t('Поставить автоотклики на паузу'), checked: to.status === 'working' },
    weekly,
  ];
}

/** «Что изменится» до сохранения: появится, уйдёт, сохранится, что можно поменять. */
export function buildStatusPreview(
  from: StatusChoice,
  to: StatusChoice,
  context: StatusPreviewContext,
): CandidateStatusPreview {
  const unchanged = sameChoice(from, to);
  const sameStatus = from.status === to.status;
  return {
    from: from.status,
    to: to.status,
    title: candidateStatusTitle(to.status, to.targetProfession),
    unchanged,
    appears: unchanged ? [] : appearsFor(to),
    leaves:
      unchanged || sameStatus
        ? []
        : [t('С первого места на «Сегодня» уйдёт: {lead}', { lead: lowerFirst(statusEffects()[from.status].todayLead) })],
    stays: staysList(),
    options: unchanged ? [] : optionsFor(to, context),
  };
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

/** При «Работаю» пауза ставится, если кандидат не снял отметку; иначе — только по отметке. */
export function shouldPauseAutoApply(
  status: CandidateStatusId,
  options: StatusChangeOptions,
): boolean {
  if (status === 'working') return options.pauseAutoApply !== false;
  return options.pauseAutoApply === true;
}

export function todayModulesFor(status: CandidateStatusId): readonly TodayStatusModule[] {
  return statusEffects()[status].modules;
}

const DAY_MS = 86_400_000;

function localSecondsSinceMidnight(now: Date, timezone: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: timezone,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const part = (type: string): number =>
    Number(parts.find((item) => item.type === type)?.value ?? 0);
  return part('hour') * 3600 + part('minute') * 60 + part('second');
}

/** «Вернуть прежний» держится до конца дня кандидата — до его ближайшей полуночи. */
export function revertDeadline(now: Date, timezone: string): string {
  const sinceMidnightMs =
    localSecondsSinceMidnight(now, timezone) * 1000 + now.getUTCMilliseconds();
  return new Date(now.getTime() - sinceMidnightMs + DAY_MS).toISOString();
}

export function normalizeTargetProfession(
  status: CandidateStatusId,
  value: string | null | undefined,
): string | null {
  if (status !== 'changing_profession' || !value) return null;
  const text = value
    .replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ')
    .trim()
    .slice(0, TARGET_PROFESSION_MAX_LENGTH);
  return text || null;
}
