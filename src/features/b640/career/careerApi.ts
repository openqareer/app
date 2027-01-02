import { CoachApiError } from '../../coach/apiClient';
import { getRoleHypotheses } from '../../coach/coachApi';
import { getResumeStudio } from '../../resume/resumeApi';
import {
  getCandidateCampaign,
  pickCampaignRoles,
  type CampaignMetaView,
} from '../../coach/matchedVacancyApi';
import { changeCareerRole } from '../../career-map/careerRoleApi';
import { skillKey } from '../../career-map/roleHypothesisAdapter';
import {
  getCheckedRoles,
  getCurrentRoleSkillAssessment,
  type RoleSkillAssessmentCurrent,
} from '../../skills/roleSkillAssessmentApi';
import { getRoleSkillDemand, type RoleSkillDemand } from '../../skills/roleSkillDemandApi';
import {
  DEFAULT_CANDIDATE_STATUS,
  type CandidateStatusId,
} from '../../../../shared/candidateStatus';
import { shareRead } from '../../shell/earlyRead';
import {
  dropSectionCache,
  readSectionCache,
  SECTION_CACHE_KEYS,
  writeSectionCache,
} from '../../shell/sectionCache';
import { getStatus } from '../profile/statusChoice';
import { readSelectionTotal } from '../vacancies/list/selectionCount';
import { loadMoneyDisplay } from '../account/moneyDisplay';
import { buildRoleRows, type RoleRow } from './rolesModel';

/** Всё, что нужно вкладке «Роли»: строки ролей, роли поиска и пробелы в навыках. */
export interface RolesData {
  readonly rows: readonly RoleRow[];
  readonly searchTitles: readonly string[];
  readonly campaign: CampaignMetaView;
  /** B811: опыт есть, а ролей нет — почему; без опыта пусто. */
  readonly emptyCause?: 'unconfirmed' | 'no_match';
  /** B940: список до смены ролей, новый ещё считается. */
  readonly recounting?: true;
}

/** Карточка «Проверка навыков»: роль поиска, проверку которой можно начать. */
export interface SkillStripData {
  /** Вопросов в проверке этой роли. */
  readonly questions: number;
  readonly role: string;
}

const key = (title: string): string => title.trim().toLocaleLowerCase('ru');

/** Требования ролей из вакансий; не прочитались — пустой список, экран читается. */
async function readDemand(): Promise<readonly RoleSkillDemand[]> {
  try {
    return (await shareRead(getRoleSkillDemand)).roles;
  } catch {
    return [];
  }
}

/**
 * Первая роль поиска, у которой проверка навыков готова. Роль, требования которой
 * ещё не собраны или которых мало, в полосу не попадает: иначе «Проверить» ведёт в тупик.
 */
type Answer = RoleSkillAssessmentCurrent | null;

// Роли спрашиваем разом (B645 s09): по очереди это 5+ запросов подряд до полосы.
function readAnswers(searchTitles: readonly string[]): Promise<readonly Answer[]> {
  return Promise.all(
    searchTitles.map((title) => getCurrentRoleSkillAssessment(title).catch(() => null)),
  );
}

/** Сервер считает срез роли 5–20 с: пятнадцать разом — очередь на весь веб (B702). */
const ROLE_BATCH = 3;

/** Тройками до первой готовой роли: дальше неё выбор не меняется. */
async function readUntilReady(searchTitles: readonly string[]): Promise<readonly Answer[]> {
  let answers: readonly Answer[] = [];
  while (answers.length < searchTitles.length) {
    const batch = await readAnswers(
      searchTitles.slice(answers.length, answers.length + ROLE_BATCH),
    );
    answers = [...answers, ...batch];
    if (batch.some((current) => current?.state === 'ready')) break;
  }
  return answers;
}

function pickReady(
  searchTitles: readonly string[],
  answers: readonly Answer[],
  orChecked: boolean,
): { readonly title: string; readonly skills: number } | null {
  const index = answers.findIndex((current) => current?.state === 'ready');
  const current = answers[index];
  if (current?.state === 'ready')
    return { title: searchTitles[index]!, skills: current.skills.length };
  if (!orChecked) return null;
  // B645 s07: пройденная проверка — не тупик: ссылка ведёт к её результату и повтору,
  // число — частые требования роли, которых нет в профиле (без данных спроса строки нет).
  const checked = answers.findIndex((answer) => answer?.state === 'result');
  return checked >= 0 ? { title: searchTitles[checked]!, skills: 0 } : null;
}

async function readyRole(
  searchTitles: readonly string[],
  orChecked = false,
): Promise<{
  readonly title: string;
  readonly skills: number;
} | null> {
  return pickReady(searchTitles, await readUntilReady(searchTitles), orChecked);
}

const BLOCKED: ReadonlySet<RoleSkillAssessmentCurrent['state']> = new Set([
  'role_not_selected',
  'source_unavailable',
  'too_few_vacancies',
  'insufficient_requirements',
  'focus_insufficient',
]);

/** B726: роль, проверка которой откроется; непрочитанную не прячем — ошибка сети не повод. */
const opensCheck = (answer: Answer) => answer === null || !BLOCKED.has(answer.state);

const demandOf = (demand: readonly RoleSkillDemand[], title: string) =>
  demand.find((entry) => key(entry.roleTitle) === key(title));

/** Сколько навыков проверить: частые требования роли, которых нет в профиле. */
function gapOf(
  demand: readonly RoleSkillDemand[],
  role: { title: string; skills: number },
): number {
  const entry = demandOf(demand, role.title);
  return entry ? entry.skills.filter((skill) => !skill.inProfile).length : role.skills;
}

/** «Чего не хватает» без данных роли — первый навык из вакансий, которого нет в профиле. */
function withLacks(
  rows: readonly RoleRow[],
  demand: readonly RoleSkillDemand[],
): readonly RoleRow[] {
  return rows.map((row) => {
    if (row.lacks) return row;
    const confirmed = new Set(row.confirmedNames.map(skillKey));
    const missing = demandOf(demand, row.title)?.skills.find(
      (skill) => !skill.inProfile && !confirmed.has(skillKey(skill.name)),
    );
    return missing ? { ...row, lacks: missing.name } : row;
  });
}

/** Строка «Проверить N навыков» в «Вакансиях» (s07): тот же счёт, что у полосы во вкладке «Роли». */
export async function readSkillGap(
  searchTitles: readonly string[],
): Promise<{ readonly gap: number; readonly role: string | null }> {
  const [ready, demand] = await Promise.all([readyRole(searchTitles, true), readDemand()]);
  return ready ? { gap: gapOf(demand, ready), role: ready.title } : { gap: 0, role: null };
}

/** B792: роль поиска читается быстро и отдельно — полоса не ждёт расчёта ролей. */
export function loadCampaign(): Promise<CampaignMetaView> {
  return shareRead(loadFreshCampaign);
}

/** Выбор ролей правит кампанию — открывается по свежей, не по показанной раньше. */
export function loadFreshCampaign(signal: AbortSignal): Promise<CampaignMetaView> {
  return getCandidateCampaign(signal);
}

const forgetRoles = () =>
  dropSectionCache(
    SECTION_CACHE_KEYS.careerCampaign,
    SECTION_CACHE_KEYS.careerRoles,
    SECTION_CACHE_KEYS.careerSkills,
    SECTION_CACHE_KEYS.matchedPool,
    SECTION_CACHE_KEYS.matchedPoolLatest,
  );

const ROLES_RETRY_MS = 5_000;
/** Как у остальных списков (`untilListBuilt`): подборку собирают до полутора минут. */
const ROLES_MAX_WAIT_MS = 120_000;

function pauseUnlessAborted(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      signal.removeEventListener('abort', done);
      resolve();
    };
    const timer = setTimeout(done, ms);
    signal.addEventListener('abort', done);
  });
}

/** B801: подбор ещё считается — сервер просит повторить через 5 с, страница ждёт скелетом. */
async function readRolesWhenCounted(
  signal: AbortSignal,
  onReason: (reason: string) => void = () => undefined,
): ReturnType<typeof getRoleHypotheses> {
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const giveUpAt = Date.now() + ROLES_MAX_WAIT_MS;
  for (;;) {
    try {
      return await getRoleHypotheses(signal, timeZone, onReason);
    } catch (error) {
      const counting = error instanceof CoachApiError && error.code === 'vacancy_match_busy';
      if (!counting || Date.now() >= giveUpAt || signal.aborted) throw error;
      await pauseUnlessAborted(ROLES_RETRY_MS, signal);
      if (signal.aborted) throw error;
    }
  }
}

/** Почему пусто: не подтверждены места или рынок ничего не назвал; нет опыта — `undefined`. */
async function emptyCauseOf(reason: string | null): Promise<RolesData['emptyCause']> {
  const view = await getResumeStudio().catch(() => null);
  if (!view?.draft?.experience.length) return undefined;
  return reason === 'candidate_profile_unconfirmed' ? 'unconfirmed' : 'no_match';
}

export async function loadRoles(signal: AbortSignal): Promise<RolesData> {
  let reason: string | null = null;
  const [roles, campaign, checked, demand, money] = await Promise.all([
    readRolesWhenCounted(signal, (value) => {
      reason = value;
    }),
    loadCampaign(),
    // B811: на Free статусы проверок отвечают 402 — это не повод терять выбор ролей.
    getCheckedRoles(signal).catch(() => []),
    readDemand(),
    loadMoneyDisplay(),
  ]);
  const searchTitles = campaign.roles.value;
  const built = buildRoleRows(roles, searchTitles, checked, campaign.titlesRu, money);
  const rows = withLacks(built, demand);
  return {
    rows,
    searchTitles,
    campaign,
    ...(rows.length === 0 ? { emptyCause: await emptyCauseOf(reason) } : {}),
  };
}

/**
 * Число вакансий выбора: единый расчёт со списком «Вакансии»; `null` — не прочитано.
 * B768: читается отдельно — таблица ролей его не ждёт (на проде запрос шёл 3,6 с).
 */
export function loadSelectionTotal(
  titles: readonly string[],
  signal: AbortSignal,
): Promise<number | null> {
  return titles.length > 0 ? readSelectionTotal(titles, signal) : Promise.resolve(null);
}

// Состав проверки на сервере: три вопроса об опыте и до трёх кейсов по частым требованиям.
const DIALOGUE_QUESTIONS = 3;
const MAX_CASES = 3;

const stripOf = (ready: Awaited<ReturnType<typeof readyRole>>): SkillStripData | null =>
  ready
    ? { questions: DIALOGUE_QUESTIONS + Math.min(MAX_CASES, ready.skills), role: ready.title }
    : null;

/** Число вопросов догружается после таблицы ролей и её не держит. */
export async function loadSkillStrip(): Promise<SkillStripData | null> {
  const campaign = await loadCampaign();
  return stripOf(await readyRole(campaign.roles.value));
}

/** B839 (390): только первая роль поиска — на проде их 15, запрос по каждой держал экран. */
export async function loadSkillStripFirst(): Promise<SkillStripData | null> {
  const campaign = await loadCampaign();
  return stripOf(await readyRole(campaign.roles.value.slice(0, 1)));
}

export interface SkillRoles {
  readonly searchTitles: readonly string[];
  /** Роли поиска, проверку которых можно открыть: выбор на месте не ведёт в тупик. */
  readonly checkable: readonly string[];
  readonly ready: string | null;
  readonly titlesRu: Readonly<Record<string, string>>;
}

/**
 * B839 (390): роли поиска без статусов проверки — статус читается только у открытой роли.
 * Какой вариант одной роли оставить (B767), говорит один список пройденных проверок.
 */
export async function loadSkillRolesOnDemand(signal: AbortSignal): Promise<SkillRoles> {
  const [campaign, checked] = await Promise.all([
    getCandidateCampaign(signal),
    getCheckedRoles(signal).catch(() => []),
  ]);
  const titlesRu = campaign.titlesRu ?? {};
  const all = campaign.roles.value;
  const passed = new Set(checked.map((entry) => key(entry.roleTitle)));
  const picked = onePerLabel(all, (index) => passed.has(key(all[index]!)), titlesRu);
  const searchTitles = picked.map((index) => all[index]!);
  return { searchTitles, checkable: searchTitles, ready: null, titlesRu };
}

/** C04 без роли в адресе: роли поиска и первая из них, проверку которой можно начать. */
export async function loadSkillRoles(signal: AbortSignal): Promise<SkillRoles> {
  const campaign = await getCandidateCampaign(signal);
  const titlesRu = campaign.titlesRu ?? {};
  const all = campaign.roles.value;
  const allAnswers = await readAnswers(all);
  const picked = onePerLabel(all, (index) => allAnswers[index]?.state === 'result', titlesRu);
  const searchTitles = picked.map((index) => all[index]!);
  const answers = picked.map((index) => allAnswers[index] ?? null);
  return {
    searchTitles,
    checkable: searchTitles.filter((_, index) => opensCheck(answers[index] ?? null)),
    ready: pickReady(searchTitles, answers, false)?.title ?? null,
    titlesRu,
  };
}

/**
 * B767: варианты одной роли с одним русским названием — одна роль на выбор. Остаётся
 * вариант с пройденной проверкой, иначе первый; место — первого варианта.
 */
function onePerLabel(
  titles: readonly string[],
  isChecked: (index: number) => boolean,
  titlesRu: Readonly<Record<string, string>>,
): readonly number[] {
  const byLabel = new Map<string, number[]>();
  titles.forEach((title, index) => {
    const label = key(titlesRu[title] ?? title);
    byLabel.set(label, [...(byLabel.get(label) ?? []), index]);
  });
  return [...byLabel.values()].map((group) => group.find(isChecked) ?? group[0]!);
}

/** B940: подборка по новым ролям считается около минуты — до неё виден прежний список. */
function whileRecounted(data: RolesData, roles: CampaignMetaView['roles']): RolesData {
  const search = new Set(roles.value.map(key));
  const originOf = (row: RoleRow): RoleRow['origin'] => {
    if (search.has(key(row.title))) return 'search';
    return row.origin === 'search' ? 'experience' : row.origin;
  };
  return {
    ...data,
    rows: data.rows.map((row) => ({ ...row, origin: originOf(row) })),
    searchTitles: roles.value,
    campaign: { ...data.campaign, roles },
    recounting: true,
  };
}

/** Роли поиска целиком: подборка пересчитывается по ним. */
export async function saveSearchRoles(
  titles: readonly string[],
  removed: readonly string[],
): Promise<readonly string[]> {
  const saved = await pickCampaignRoles(titles, removed);
  const before = readSectionCache<{ readonly data: RolesData }>(SECTION_CACHE_KEYS.careerRoles);
  forgetRoles();
  if (before) {
    const data = whileRecounted(before.data, saved.roles);
    writeSectionCache(SECTION_CACHE_KEYS.careerRoles, { data });
  }
  return saved.roles.value;
}

/** «Назвать свою роль»: роль становится ролью поиска. */
export async function addOwnRole(title: string): Promise<void> {
  await changeCareerRole('add', title);
  forgetRoles();
}

/** Тариф с одной ролью: названная роль встаёт вместо всех прежних. */
export async function replaceSearchRole(title: string): Promise<void> {
  const campaign = await getCandidateCampaign();
  const others = campaign.roles.value.filter((other) => key(other) !== key(title));
  await saveSearchRoles([title], others);
}

/** «Отменить» в тосте: только что названная роль уходит из поиска. */
export async function removeOwnRole(title: string): Promise<void> {
  await changeCareerRole('remove', title);
  forgetRoles();
}

/** Статус кандидата для выбора экрана; не прочитался — экран как при «Ищу работу». */
export async function loadStatusId(signal: AbortSignal): Promise<CandidateStatusId> {
  try {
    return (await getStatus(signal)).current.status;
  } catch {
    return DEFAULT_CANDIDATE_STATUS;
  }
}
