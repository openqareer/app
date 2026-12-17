import { t } from '../../../../shared/i18n/t';
import type { HintSection } from '../../../../shared/sectionHints';

/** Состояние кандидата, по которому выбирается набор шагов. */
export interface HintCandidateState {
  /** В резюме есть хотя бы одно место работы. */
  readonly hasExperience: boolean;
  /** У резюме есть целевая роль. */
  readonly hasRole: boolean;
  readonly hasResponses: boolean;
  readonly interviewScheduled: boolean;
}

/** Шаг подсказки: что сделать → что кандидат получит. */
export interface HintStep {
  readonly key: string;
  /** Что сделать, в повелительном наклонении. */
  readonly title: string;
  /** Что кандидат получит. */
  readonly result: string;
  /** Селекторы цели по порядку; берётся первая видимая. */
  readonly targets: readonly string[];
}

const MAX_STEPS = 3;
const MAX_STEPS_BY_SECTION: Partial<Record<HintSection, number>> = { responses: 2 };

const nav = (path: string): readonly string[] => [
  `.bottomnav a[href="${path}"]`,
  `.rail a[href="${path}"]`,
];

const col = (index: number): readonly string[] => [
  `.page .col:nth-of-type(1) > :nth-child(${index})`,
  `.page > :nth-child(${index})`,
];

const TODAY = {
  experience: {
    key: 'today-experience',
    title: t('Добавьте опыт в профиль'),
    result: t('Письма и подбор вакансий станут точнее.'),
    targets: nav('/app/profile'),
  },
  role: {
    key: 'today-role',
    title: t('Выберите роль для поиска'),
    result: t('Получите подборку вакансий с деньгами и совпадением.'),
    targets: nav('/app/career'),
  },
  interview: {
    key: 'today-interview',
    title: t('Подготовьтесь к интервью'),
    result: t('Получите вопросы и пробное интервью.'),
    targets: nav('/app/responses'),
  },
  lead: {
    key: 'today-lead',
    title: t('Проверьте письмо и откликнитесь'),
    result: t('Отклик уйдёт с готовым письмом и резюме.'),
    targets: ['.td-next', '.lead', ...col(1)],
  },
  todo: {
    key: 'today-todo',
    title: t('Закройте дела из списка'),
    result: t('У каждой строки готовое действие: откликнуться или открыть пост.'),
    targets: ['.td-todo', ...col(2)],
  },
  vacancy: {
    key: 'today-vacancy',
    title: t('Откройте новую вакансию'),
    result: t('Увидите деньги и совпадение с профилем и откликнетесь из строки.'),
    targets: ['.td-vl', ...col(3)],
  },
} satisfies Record<string, HintStep>;

const PROFILE = {
  experience: {
    key: 'profile-experience',
    title: t('Добавьте место работы'),
    result: t('Результаты и деньги попадут в резюме и письма.'),
    targets: ['.mx-add', '.psec > summary', '.psec'],
  },
  roles: {
    key: 'profile-roles',
    title: t('Проверьте роли и город'),
    result: t('Вакансии подберутся под них, число видно сразу.'),
    targets: ['.fork-r', '.phead-city', '.phead-main', '.phead'],
  },
  place: {
    key: 'profile-place',
    title: t('Поправьте место работы'),
    result: t('Нажмите «Изменить»: результаты и деньги попадут в резюме и письма.'),
    targets: ['.prof', '.job', '.psec'],
  },
  linkedin: {
    key: 'profile-linkedin',
    title: t('Подключите LinkedIn'),
    result: t('Опыт добавится оттуда, и вы увидите, что в профиле LinkedIn поправить.'),
    targets: ['.srcs', 'a[href="/app/profile/sources"]'],
  },
} satisfies Record<string, HintStep>;

const CAREER = {
  pickRole: {
    key: 'career-pick-role',
    title: t('Выберите роль для поиска'),
    result: t('Получите подборку вакансий с деньгами и совпадением.'),
    targets: ['.role-strip', '.page > :nth-child(1)'],
  },
  vacancies: {
    key: 'career-vacancies',
    title: t('Откройте вакансии по роли'),
    result: t('Получите подборку с деньгами и процентом совпадения.'),
    targets: ['.role-strip', '.page > :nth-child(1)'],
  },
  money: {
    key: 'career-money',
    title: t('Сравните деньги по ролям'),
    result: t('Нажмите «Вакансии» у роли и увидите, что на неё есть сейчас.'),
    targets: ['.c9-near', '.page table'],
  },
  skills: {
    key: 'career-skills',
    title: t('Пройдите проверку навыков'),
    result: t('Подтверждённые навыки работодатель увидит в вашем резюме.'),
    targets: ['.sk-strip', '.gap-strip'],
  },
} satisfies Record<string, HintStep>;

const VACANCIES = {
  filters: {
    key: 'vacancies-filters',
    title: t('Задайте город, формат и деньги'),
    result: t('В подборке останутся вакансии, куда вы готовы идти.'),
    targets: ['.vt-fbar', '.vt-mfilter'],
  },
  fit: {
    key: 'vacancies-fit',
    title: t('Нажмите на процент'),
    result: t('Увидите, что совпало с вашим опытом и чего не хватает.'),
    targets: ['.vt-row .vt-fitc', '.vt-row'],
  },
  apply: {
    key: 'vacancies-apply',
    title: t('Откликнитесь из строки'),
    result: t('Письмо и резюме соберутся под вакансию, отклик появится в «Откликах».'),
    targets: ['.vt-row:nth-of-type(2) .vt-role', '.vt-row .vt-role', '.vt-row'],
  },
} satisfies Record<string, HintStep>;

const RESPONSES = {
  first: {
    key: 'responses-first',
    title: t('Откликнитесь на вакансию'),
    result: t('Отклик появится здесь со статусом, и вы увидите ответ работодателя.'),
    targets: nav('/app/vacancies'),
  },
  follow: {
    key: 'responses-follow',
    title: t('Возвращайтесь сюда за ответами'),
    result: t('Статус каждого отклика обновится в его строке.'),
    targets: ['.ot-head', '.ot-wrap'],
  },
  send: {
    key: 'responses-send',
    title: t('Проверьте письмо и отправьте'),
    result: t('Отклик уйдёт работодателю, а статус обновится в строке.'),
    targets: ['.ot-row.is-next', '.ot-row'],
  },
  interview: {
    key: 'responses-interview',
    title: t('Позвали на интервью? Откройте подготовку'),
    result: t('Получите вопросы и пробное интервью.'),
    targets: ['.ot-head .chips', '.ot-head'],
  },
} satisfies Record<string, HintStep>;

function today(state: HintCandidateState): readonly HintStep[] {
  if (state.interviewScheduled) return [TODAY.interview, TODAY.lead, TODAY.todo];
  if (!state.hasExperience) return [TODAY.experience, TODAY.lead, TODAY.todo];
  if (!state.hasRole) return [TODAY.role, TODAY.lead, TODAY.todo];
  return [TODAY.lead, TODAY.todo, TODAY.vacancy];
}

function profile(state: HintCandidateState): readonly HintStep[] {
  if (!state.hasExperience) return [PROFILE.experience, PROFILE.roles, PROFILE.linkedin];
  return [PROFILE.roles, PROFILE.place, PROFILE.linkedin];
}

function career(state: HintCandidateState): readonly HintStep[] {
  if (!state.hasRole) return [CAREER.pickRole, CAREER.money];
  return [CAREER.vacancies, CAREER.money, CAREER.skills];
}

function responses(state: HintCandidateState): readonly HintStep[] {
  if (state.interviewScheduled) return [RESPONSES.send, RESPONSES.interview];
  if (!state.hasResponses) return [RESPONSES.first, RESPONSES.follow];
  return [RESPONSES.send, RESPONSES.interview];
}

const PICKERS: Record<HintSection, (state: HintCandidateState) => readonly HintStep[]> = {
  today,
  profile,
  career,
  vacancies: () => [VACANCIES.filters, VACANCIES.fit, VACANCIES.apply],
  responses,
};

/** 2–3 шага раздела по состоянию кандидата; порядок — как показывать. */
export function pickHintSteps(
  section: HintSection,
  state: HintCandidateState,
): readonly HintStep[] {
  const limit = MAX_STEPS_BY_SECTION[section] ?? MAX_STEPS;
  return PICKERS[section](state).slice(0, limit);
}
