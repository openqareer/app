import { dayMonth as longDay, isRussianInterface } from '../../../../shared/i18n/dates';
import { t } from '../../../../shared/i18n/t';
import type { CandidateFootprintAudit } from '../../../../shared/candidateFootprint';
import type {
  FootprintRiskActionKind,
  FootprintRiskItem,
  FootprintRiskLevel,
  FootprintRiskSummary,
} from '../../../../shared/footprintRisk';
import type { IconName } from '../kit';
import type { B640Node } from '../routes';

/** Пункт плана поиска без названия источника: только что и по каким данным ищем. */
export interface PlanItem {
  readonly id: string;
  readonly kind: 'username' | 'email' | 'profile_url' | 'name' | 'work_context';
  readonly preview: string;
  readonly selectedByDefault: boolean;
  readonly available: boolean;
  /** Ссылка из контактов профиля: её можно убрать (B668). */
  readonly profileLink?: string;
}

/** Одна строка «Данных для поиска»: одинаковые запросы к разным источникам слиты в одну. */
export interface PlanGroup {
  readonly key: string;
  readonly kind: PlanItem['kind'];
  readonly label: string;
  readonly ids: readonly string[];
  readonly profileLink?: string;
}

export function planGroups(plan: readonly PlanItem[]): readonly PlanGroup[] {
  const groups = new Map<string, PlanGroup>();
  for (const item of plan) {
    if (!item.available) continue;
    const key = `${item.kind}\0${item.preview}`;
    const prev = groups.get(key);
    groups.set(
      key,
      prev
        ? { ...prev, ids: [...prev.ids, item.id] }
        : {
            key,
            kind: item.kind,
            label: item.preview,
            ids: [item.id],
            ...(item.profileLink ? { profileLink: item.profileLink } : {}),
          },
    );
  }
  return [...groups.values()];
}

export function defaultSelection(plan: readonly PlanItem[]): ReadonlySet<string> {
  return new Set(
    planGroups(plan)
      .filter((group) => plan.some((item) => group.ids.includes(item.id) && item.selectedByDefault))
      .map((group) => group.key),
  );
}

export function selectedIds(
  groups: readonly PlanGroup[],
  selected: ReadonlySet<string>,
): readonly string[] {
  return groups.filter((group) => selected.has(group.key)).flatMap((group) => group.ids);
}

const KIND_WORD: Readonly<Record<PlanItem['kind'], (count: number) => string>> = {
  name: (count) =>
    t('{count, plural, =1 {имя} one {# имя} few {# имени} many {# имён} other {# имени}}', {
      count,
    }),
  email: (count) =>
    t('{count, plural, =1 {почта} one {# почта} few {# почты} many {# почт} other {# почты}}', {
      count,
    }),
  username: (count) =>
    t('{count, plural, =1 {ник} one {# ник} few {# ника} many {# ников} other {# ника}}', {
      count,
    }),
  profile_url: (count) =>
    t('{count, plural, =1 {ссылка} one {# ссылка} few {# ссылки} many {# ссылок} other {# ссылки}}', {
      count,
    }),
  work_context: (count) =>
    t('{count, plural, =1 {место работы} one {# место работы} few {# места работы} many {# мест работы} other {# места работы}}', {
      count,
    }),
};
const KIND_ORDER: readonly PlanItem['kind'][] = [
  'name',
  'email',
  'username',
  'profile_url',
  'work_context',
];

/** Город идёт в плане тем же видом, что места работы; формулировка — из плана поиска (B668). */
const cityWording = (): string => t('Искать имя и город «{city}»', { city: '\u0000' }).split('\u0000')[0]!;
const isCity = (group: PlanGroup): boolean =>
  group.kind === 'work_context' && group.label.startsWith(cityWording());

/** «имя, почта, 2 ссылки» — по чему ищем, без способа поиска. */
export function searchByLine(groups: readonly PlanGroup[], selected: ReadonlySet<string>): string {
  const parts: string[] = [];
  for (const kind of KIND_ORDER) {
    const count = groups.filter(
      (group) => group.kind === kind && !isCity(group) && selected.has(group.key),
    ).length;
    if (count === 0) continue;
    parts.push(KIND_WORD[kind](count));
  }
  if (groups.some((group) => isCity(group) && selected.has(group.key))) parts.push(t('город'));
  return parts.join(', ');
}

/** Доля законченных проверок для полосы ожидания. */
export function auditProgress(audit: CandidateFootprintAudit | null): {
  done: number;
  total: number;
} {
  const statuses = audit?.adapterStatuses.filter((status) => status.state !== 'not_run') ?? [];
  return {
    done: statuses.filter((status) => status.state !== 'pending').length,
    total: Math.max(statuses.length, 1),
  };
}

/** Сколько проверок не прошло: строка ошибки с «Повторить». */
export function failedChecks(audit: CandidateFootprintAudit | null): number {
  if (!audit || audit.state === 'pending') return 0;
  const failed = audit.adapterStatuses.filter((status) => status.state === 'source_error').length;
  return audit.state === 'failed' ? Math.max(failed, 1) : failed;
}

/** Строка сбоя F2б, как в макете: «2 категории не проверены». */
export function uncheckedLine(count: number): string {
  return t(
    '{count, plural, one {# категория не проверена} few {# категории не проверены} many {# категорий не проверены} other {# категории не проверены}}',
    { count },
  );
}

/** Строка «Риск» находки, как в макете g08f: причина с прописной; уровень уже в плашке сверху. */
export function riskLine(item: Pick<FootprintRiskItem, 'levelLabel' | 'levelReason'>): string {
  const reason = item.levelReason;
  return reason ? `${reason[0]!.toUpperCase()}${reason.slice(1)}` : item.levelLabel;
}

const SHORT = new Intl.DateTimeFormat('ru-RU', { day: '2-digit', month: '2-digit' });

const shortDay = (date: Date): string =>
  isRussianInterface() ? SHORT.format(date) : longDay(date, 'short');

export function dayMonth(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : longDay(date);
}

export function shortDate(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? null : shortDay(date);
}

export function findingsWord(count: number): string {
  return t(
    '{count, plural, one {# находка} few {# находки} many {# находок} other {# находки}}',
    { count },
  );
}

/** Цвет метки уровня, как в макете: риск — `part`, низкий — `miss`, полезное — `ok`. */
export function levelTag(level: FootprintRiskLevel | null): string {
  if (level === 'useful') return 'tag ok';
  if (level === 'low') return 'tag miss';
  return level === 'high' ? 'tag part is-high' : 'tag part';
}

export const ACTION_ICON: Readonly<Record<FootprintRiskActionKind, IconName>> = {
  close_account: 'lock',
  check_now: 'flag',
  ask_to_fix: 'edit',
  hide: 'eyeoff',
  add_to_profile: 'plus',
  confirm_owner: 'flag',
  not_mine: 'close',
};

/** Находки, которые ещё стоит разобрать: открытые и не полезные. */
export function openRisks(summary: FootprintRiskSummary): readonly FootprintRiskItem[] {
  return summary.items.filter((item) => !item.resolved && item.level !== 'useful');
}

export function usefulItems(summary: FootprintRiskSummary): readonly FootprintRiskItem[] {
  return summary.items.filter((item) => item.level === 'useful');
}

/** Действия полезной находки: путь удаления у неё не открывается. */
const USEFUL_ACTIONS: ReadonlySet<string> = new Set(['add_to_profile', 'not_mine']);

/** Ведёт ли действие на экран находки f03b (у полезной находки — нет). */
export function opensRemovalPath(item: FootprintRiskItem): boolean {
  return item.action !== null && !USEFUL_ACTIONS.has(item.action.kind);
}

/** «Проверить» ждёт решения кандидата; «стоит убрать» — остальные действия удаления. */
const REVIEW_ACTIONS: ReadonlySet<string> = new Set(['check_now', 'confirm_owner']);

/**
 * B645 f03: главная кнопка — первая находка, которую стоит убрать (как «Убрать телефон» в
 * макете); убирать нечего — первая страница, которую нужно проверить.
 */
export function firstToRemove(risks: readonly FootprintRiskItem[]): FootprintRiskItem | undefined {
  const paths = risks.filter(opensRemovalPath);
  return paths.find((item) => !REVIEW_ACTIONS.has(item.action?.kind ?? '')) ?? paths[0];
}

/**
 * B727: страница по нику — кандидат решает, его ли она. Строка ведёт на f03b (B382: из списка
 * внешних ссылок нет, макет p02), а сама страница открывается уже с f03b.
 */
export function confirmsOwner(item: FootprintRiskItem): boolean {
  return item.action?.kind === 'confirm_owner' && item.url !== null;
}

/** Готовый текст письма владельцу сайта; отправляет сам кандидат. */
export function letterText(item: FootprintRiskItem, signature = ''): string {
  if (item.action?.kind === 'close_account') return accountLetter(item, signature);
  const { mismatch, url } = item;
  if (mismatch) {
    const { field, foundValue, profileValue } = mismatch;
    return url
      ? t(
          'Здравствуйте. На странице {url} указано: {field} — «{foundValue}». Это неточно: верно — «{profileValue}». Прошу исправить и ответить на это письмо.',
          { url, field, foundValue, profileValue },
        )
      : t(
          'Здравствуйте. На вашем сайте указано: {field} — «{foundValue}». Это неточно: верно — «{profileValue}». Прошу исправить и ответить на это письмо.',
          { field, foundValue, profileValue },
        );
  }
  const what = titleIsSite(item) ? '' : `: ${item.title.toLowerCase()}`;
  return url
    ? t(
        'Здравствуйте. На странице {url} опубликованы мои данные{what}. Прошу удалить их и ответить на это письмо.',
        { url, what },
      )
    : t(
        'Здравствуйте. На вашем сайте опубликованы мои данные{what}. Прошу удалить их и ответить на это письмо.',
        { what },
      );
}

/** Старый аккаунт просим удалить целиком, с отзывом согласия, и подписываем именем кандидата. */
function accountLetter(item: FootprintRiskItem, signature: string): string {
  const body = item.url
    ? t(
        'Здравствуйте! Прошу удалить мою учётную запись на странице {url} и все связанные с ней данные. Я больше не пользуюсь сервисом и отзываю согласие на обработку персональных данных.',
        { url: item.url },
      )
    : t(
        'Здравствуйте! Прошу удалить мою учётную запись и все связанные с ней данные. Я больше не пользуюсь сервисом и отзываю согласие на обработку персональных данных.',
      );
  return signature ? `${body}\n\n${signature}` : body;
}

/** Заголовок находки — просто адрес сайта: он ничего не говорит о данных. */
function titleIsSite(item: FootprintRiskItem): boolean {
  const title = item.title
    .trim()
    .toLowerCase()
    .replace(/^www\./u, '');
  if (!item.url) return false;
  try {
    return new URL(item.url).hostname.toLowerCase().replace(/^www\./u, '') === title;
  } catch {
    return false;
  }
}


/** Почтовые программы обрезают длинные адреса mailto: текст письма ограничиваем. */
const MAILTO_BODY_MAX = 1500;

export function mailtoHref(item: FootprintRiskItem, signature = ''): string {
  const subject = item.mismatch ? t('Прошу исправить данные') : t('Прошу удалить мои данные');
  const body = letterText(item, signature).slice(0, MAILTO_BODY_MAX);
  return `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export const GOOGLE_REMOVAL_URL = 'https://support.google.com/websearch/answer/12719076';
export const YANDEX_REMOVAL_URL = 'https://yandex.ru/support/abuse/ru/troubleshooting/oblivion.md';

/** Корень страницы: код узла адреса и раздел (их ждёт оболочка), вариант — отдельно. */
export function pageAttrs(node: B640Node, state?: string): Record<string, string> {
  return {
    'data-b640-node': node.code,
    'data-b640-section': node.section,
    ...(state ? { 'data-b640-state': state } : {}),
  };
}

/** G8b на 390: три числа обзора — убрать, решить самому и то, что в пользу кандидата. */
export function overviewCounts(
  items: readonly FootprintRiskItem[],
): readonly { readonly value: number; readonly label: string; readonly tone: string }[] {
  const open = items.filter((item) => !item.resolved);
  const wait = open.filter((item) => item.action && REVIEW_ACTIONS.has(item.action.kind));
  const remove = open.filter((item) => opensRemovalPath(item) && !wait.includes(item));
  const good = items.filter((item) => item.level === 'useful');
  return [
    { value: remove.length, label: t('стоит убрать'), tone: 'is-risk' },
    { value: wait.length, label: t('ждёт вашего решения'), tone: 'is-wait' },
    { value: good.length, label: t('в пользу вас'), tone: 'is-good' },
  ];
}
