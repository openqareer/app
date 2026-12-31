import type { SQLInputValue } from 'node:sqlite';
import type { FunctionCode } from '../../shared/roleTaxonomy';
import type { FreshnessWindow } from './vacancyPoolQuery';
import type { MatchGeography } from './matchGeography';
import type { GradeRange } from './titleParse/gradeRange';
import { SEMANTIC_COVER_INDEX } from '../data/titleParseSchema';
import { MATCH_FACTS_TABLE } from './matchFactsTable';
import { leadCode, MATCH_LEAD_RANK, MATCH_LEAD_TABLE } from './matchLeadTable';
import { matchField, matchPayload, matchSource, matchUrl, hasPoolRecord } from './matchRowTable';

/**
 * Смысловой подбор (B267 S3, план §5): равенство по индексу
 * `vacancy_semantic_match_cover` вместо LIKE по описанию, без второй фазы
 * добивки — пусто значит пусто. `functionCodes` не бывает пустым: вызывающая
 * сторона откатывается на legacy раньше, чем построить этот запрос.
 */
export interface SemanticMatchQueryInput {
  readonly functionCodes: readonly FunctionCode[];
  /** `null` — кандидат без известного уровня, окно уровня не сужает подбор. */
  readonly levelRank: number | null;
  /** Нижняя граница окна уровня; без неё — ступень ниже `levelRank`. */
  readonly levelFloorRank?: number | null;
  /** Своя нижняя граница у функции; функция вне списка берёт `levelFloorRank`. */
  readonly functionLevelFloors?: Readonly<Partial<Record<FunctionCode, number>>>;
  /** Роли специалиста кампании: ниже порога функции проходит строка с таким названием. */
  readonly functionSpecialistTitles?: Readonly<Partial<Record<FunctionCode, readonly string[]>>>;
  /** Города и удалёнка кампании: предел чтения не тратится на чужие города. */
  readonly geography?: MatchGeography;
  /** Грейд кандидата: строка с непересекающимся диапазоном не идёт; строка без грейда проходит. */
  readonly gradeRange?: GradeRange | null;
  readonly window: FreshnessWindow;
  readonly preferRemote: boolean;
  readonly limit: number;
  /** B941: брать только строки, у которых есть запись пула (`hasPoolRecord`). */
  readonly requireRecord?: boolean;
  /** B702: узкая таблица фактов перенесена целиком (`matchFactsTable`). */
  readonly facts?: boolean;
  /** B702: таблица руководящих вакансий заполнена (`matchLeadTable`). */
  readonly lead?: boolean;
  /** B839: `places` — только поля, нужные числам мест, а не вся запись. */
  readonly projection?: 'places';
}

const ALIVE = 'i.expired = 0';

const PLACE_ROW_FIELDS = [
  'title',
  'company',
  'location',
  'isRemote',
  'remoteScope',
  'salary',
  'url',
];
function placeField(field: string): string {
  if (field === 'url') return matchUrl('sel.projection', 'sel.id');
  const value = matchField('sel.projection', field);
  return field === 'salary' ? `json(${value})` : value;
}
const PLACE_ROW_COLUMN = `json_object('id', sel.id, ${PLACE_ROW_FIELDS.map(
  (field) => `'${field}', ${placeField(field)}`,
).join(', ')})`;

/**
 * Свежесть — по дате пула: дата смыслового индекса могла остаться от первой
 * публикации (аудит 01.11). Индекс читается с запасом в 30 дней — так ветка
 * остаётся диапазоном по `vacancy_semantic_match_cover`; на проде 0.9 с вместо 0.5.
 */
const STALE_SEMANTIC_DATE_SLACK_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * Одна ветка на код функции (план §5 п.3): у массовой функции (`eng` ≈ 30 %
 * пула) `IN (...)` + `GROUP BY` по всем кодам сразу сортировал сотни тысяч
 * совпавших строк одним temp b-tree (замер до правки — 957–1542 мс на 750
 * тыс. строк). Каждая ветка использует `vacancy_semantic_match_cover` напрямую под
 * свой `ORDER BY published_ms DESC LIMIT`, без полной сортировки функции;
 * слияние веток идёт уже по ограниченному числу строк (после правки — 3–9 мс
 * на том же наборе, см. `semanticMatchQuery.bench.test.ts`). Смежной
 * продуктовой ветки нет (CPO 26.10): продуктовая роль попадает в подбор, только
 * если `product` есть среди функций ролей кандидата.
 */
function buildFunctionBranch(
  levelFilter: string,
  excludedFunctionFilter: string,
  geographyFilter: string,
  isTargetFunction: boolean,
  placeOrder: string,
  factsTable: string,
): string {
  return `SELECT *, ROW_NUMBER() OVER (ORDER BY ${placeOrder}p DESC) AS place FROM (
    SELECT s.id AS id, s.published_ms AS p, i.is_remote AS remote,
      ${isTargetFunction ? 1 : 0} AS target
    FROM vacancy_semantic s INDEXED BY ${SEMANTIC_COVER_INDEX}
    JOIN ${factsTable} i ON i.id = s.id
    WHERE s.function_code = ? ${levelFilter} ${excludedFunctionFilter} ${geographyFilter}
      AND s.published_ms BETWEEN ? AND ? AND i.published_ms BETWEEN ? AND ?
      AND ${ALIVE} AND i.is_active = 1
    ORDER BY s.published_ms DESC
    LIMIT ?
  )`;
}

/**
 * Аудит 01.11: 3 000 самых новых строк по всей географии вытесняли Москву —
 * из 487 руководящих вакансий города в подборку попадали 29. Место читается
 * из проекции сведения той же строки.
 *
 * 03.11: страна разворачивается в сотни городов («США» — 648 названий). Перебор
 * `instr` по каждому написанию стоил 4,3 с на проде для Москва+США. Теперь
 * место режется на части (`,` `;` `(` ` - ` …) и каждая часть ищется целиком
 * в одной строке названий: Москва+США — 1,1 с, Москва+ОАЭ+удалённо — 0,7 с.
 * Заодно ушли ложные совпадения подстрок («Ташкент» содержал «Кент»).
 */
function buildGeographyFilter(
  geography: MatchGeography | undefined,
  facts: boolean,
  /** Псевдоним строки с местом и областью удалёнки. */
  row = 'i',
): {
  sql: string;
  params: string[];
} {
  if (!geography || geography.cityNames.length === 0) return { sql: '', params: [] };
  const placeSource = facts
    ? `SELECT ${placeParts(`${row}.location`)} AS parts WHERE ${row}.has_input = 1`
    : `SELECT ${placeParts(matchField('p.projection', 'location'))} AS parts
          FROM (SELECT ${matchSource('s.id')} AS projection) p WHERE p.projection IS NOT NULL`;
  const places = `EXISTS (SELECT 1 FROM (
          ${placeSource}
        ) place, json_each(CASE WHEN json_valid(place.parts) THEN place.parts ELSE '[]' END) part
        WHERE instr(?, char(1) || trim(part.value) || char(1)) > 0)`;
  const remote = geography.remote ? [remoteCondition(geography.remoteAreas, facts, row)] : [];
  const remoteParams =
    geography.remote && geography.remoteAreas.length > 0
      ? [JSON.stringify(geography.remoteAreas)]
      : [];
  return {
    sql: `AND (${[...remote, places].join(' OR ')})`,
    params: [...remoteParams, placeNameList(geography.cityNames)],
  };
}

const PLACE_SEPARATORS = [';', '|', '/', '(', ')', ' - ', ' – ', ' — ', ':'];

/** Место строки — JSON-массив частей в нижнем регистре (латиница; кириллицу `lower` не знает). */
function placeParts(column: string): string {
  const location = `replace(replace(lower(coalesce(${column}, '')), '\\', ''), '"', '')`;
  const commas = PLACE_SEPARATORS.reduce(
    (sql, separator) => `replace(${sql}, '${separator}', ',')`,
    location,
  );
  return `'["' || replace(${commas}, ',', '","') || '"]'`;
}

const LATIN_NAME = /^[\p{Script=Latin}\s.'’-]+$/u;

/**
 * Названия одной строкой через `char(1)`: латиница — в нижнем регистре, как
 * часть места после `lower`; кириллица — во всех написаниях, которые встречаются.
 */
function placeNameList(names: readonly string[]): string {
  const variants = names.flatMap((name) => {
    const lower = name.toLocaleLowerCase('ru-RU');
    if (LATIN_NAME.test(name)) return [lower];
    const capital = lower.charAt(0).toLocaleUpperCase('ru-RU') + lower.slice(1);
    const titled = lower.replace(
      /(^|[\s-])(\p{L})/gu,
      (_, gap: string, letter: string) => `${gap}${letter.toLocaleUpperCase('ru-RU')}`,
    );
    return [name, lower, capital, titled, lower.toLocaleUpperCase('ru-RU')];
  });
  const unique = Array.from(new Set(variants.map((name) => name.trim()).filter(Boolean)));
  return `\u0001${unique.join('\u0001')}\u0001`;
}

/**
 * 03.11: «Удалённо из РФ» не тратит окно чтения на удалёнку «только США».
 * Область читается один раз на строку, коды идут одним JSON-параметром;
 * строка без посчитанной области проходит, как раньше.
 */
function remoteCondition(areas: readonly string[], facts: boolean, row: string): string {
  if (areas.length === 0) return `${row}.is_remote = 1`;
  const scopeSource = facts
    ? `SELECT ${row}.remote_scope AS scope WHERE ${row}.has_input = 1`
    : `SELECT ${matchField('p.projection', 'remoteScope')} AS scope
          FROM (SELECT ${matchSource('s.id')} AS projection) p WHERE p.projection IS NOT NULL`;
  return `(${row}.is_remote = 1 AND EXISTS (SELECT 1 FROM (
          ${scopeSource}
        ) remote WHERE remote.scope IS NULL OR remote.scope = 'global'
          OR EXISTS (SELECT 1 FROM json_each(?) area
            WHERE instr(',' || remote.scope || ',', ',' || area.value || ',') > 0)))`;
}

function buildExcludedTitleFilter(excludedFunctions: readonly ('sales' | 'marketing')[]): string {
  if (excludedFunctions.length === 0) return '';
  const normalizedTitle = `lower(replace(replace(replace(replace(replace(s.title_key,
    '&', ' '), '-', ' '), '/', ' '), ',', ' '), ':', ' '))`;
  return excludedFunctions
    .map((code) => `AND instr(' ' || ${normalizedTitle} || ' ', ' ${code} ') = 0`)
    .join('\n      ');
}

function queryFunctionCodesFor(targetCodes: readonly FunctionCode[]): FunctionCode[] {
  return Array.from(new Set(targetCodes));
}

function excludedFunctionCodesFor(targetCodes: readonly FunctionCode[]) {
  return (['sales', 'marketing', 'finance', 'project-mgmt', 'education'] as const).filter(
    (code) => !targetCodes.includes(code),
  );
}

function buildExcludedFunctionFilter(excludedFunctions: readonly string[]): string {
  if (excludedFunctions.length === 0) return '';
  const excludedCommercialFunctions = excludedFunctions.filter(
    (code): code is 'sales' | 'marketing' => code === 'sales' || code === 'marketing',
  );
  return `AND NOT EXISTS (
        SELECT 1 FROM vacancy_semantic excluded
        WHERE excluded.id = s.id AND excluded.function_code IN (${excludedFunctions
          .map(() => '?')
          .join(', ')})
      ) ${buildExcludedTitleFilter(excludedCommercialFunctions)}`;
}

/** Строка без грейда проходит; поиск по первичному ключу на строку, без цепочки OR по множеству. */
const GRADE_FILTER = `AND NOT EXISTS (SELECT 1 FROM vacancy_grade g
        WHERE g.title_key = s.title_key AND (g.grade_max < ? OR g.grade_min > ?))`;

// У источника уровень часто отсутствует даже у релевантной руководящей роли. Неизвестный уровень
// остаётся видимым и ранжируется объяснением, а не исчезает до того, как кандидат сможет его прочитать.
function levelFilterOf(input: SemanticMatchQueryInput, specialistTitles: number): string {
  const specialists = Array.from({ length: specialistTitles }, () => 'instr(s.title_key, ?) > 0');
  const named = specialists.length
    ? ` OR (s.level_rank < ? AND (${specialists.join(' OR ')}))`
    : '';
  const level =
    input.levelRank === null
      ? ''
      : `AND (s.level_rank BETWEEN ? AND ? OR s.level_rank IS NULL${named})`;
  return `${level} ${input.gradeRange ? GRADE_FILTER : ''}`;
}

function specialistTitlesOf(input: SemanticMatchQueryInput, code: FunctionCode): readonly string[] {
  return input.levelRank === null ? [] : (input.functionSpecialistTitles?.[code] ?? []);
}

function levelFloorOf(
  input: SemanticMatchQueryInput,
  code: FunctionCode,
  levelRank: number,
): number {
  return Math.min(
    input.functionLevelFloors?.[code] ?? input.levelFloorRank ?? levelRank,
    levelRank - 1,
  );
}

function levelParamsOf(input: SemanticMatchQueryInput, code: FunctionCode): SQLInputValue[] {
  if (input.levelRank === null) return [];
  const floor = levelFloorOf(input, code, input.levelRank);
  const range = [floor, input.levelRank + 1];
  const titles = specialistTitlesOf(input, code);
  return titles.length ? [...range, floor, ...titles] : range;
}

/** Проекция читается один раз на строку (`LIMIT -1` не даёт SQLite подставить её дважды). */
function projectionOf({ projection: wanted, requireRecord }: SemanticMatchQueryInput): string {
  const [source, column] =
    wanted === 'places' ? [matchSource, PLACE_ROW_COLUMN] : [matchPayload, 'sel.projection'];
  return `${column} AS payload
      FROM (SELECT s.*, ${source('s.id')} AS projection FROM selected s
        ${requireRecord ? `WHERE ${hasPoolRecord('s.id')}` : ''} LIMIT -1)`;
}

interface QueryPart {
  readonly sql: string;
  readonly params: readonly SQLInputValue[];
}

const freshParams = ({ window }: SemanticMatchQueryInput): readonly number[] => [
  window.fromMs - STALE_SEMANTIC_DATE_SLACK_MS,
  window.toMs,
  window.fromMs,
  window.toMs,
];

const gradeParams = ({ gradeRange }: SemanticMatchQueryInput): readonly number[] =>
  gradeRange ? [gradeRange.min, gradeRange.max] : [];

/** Функция, прочитанная из `vacancy_semantic`; `level` — условие уровня вместо обычного. */
function semanticBranch(
  input: SemanticMatchQueryInput,
  code: FunctionCode,
  placeOrder: string,
  level: QueryPart = {
    sql: levelFilterOf(input, specialistTitlesOf(input, code).length),
    params: [...levelParamsOf(input, code), ...gradeParams(input)],
  },
): QueryPart {
  const excluded = excludedFunctionCodesFor(input.functionCodes);
  const geography = buildGeographyFilter(input.geography, Boolean(input.facts));
  return {
    sql: buildFunctionBranch(
      level.sql,
      buildExcludedFunctionFilter(excluded),
      geography.sql,
      input.functionCodes.includes(code),
      placeOrder,
      input.facts ? MATCH_FACTS_TABLE : 'vacancy_pool_index',
    ),
    params: [
      code,
      ...level.params,
      ...excluded,
      ...geography.params,
      ...freshParams(input),
      input.limit,
    ],
  };
}

/** Весь подбор кандидата лежит в `vacancy_match_lead`: ни одна функция не опускается ниже её ступени. */
function readsLeadTable(input: SemanticMatchQueryInput): boolean {
  const { levelRank } = input;
  if (!input.lead || !input.facts || levelRank === null) return false;
  return input.functionCodes.every(
    (code) => levelFloorOf(input, code, levelRank) >= MATCH_LEAD_RANK,
  );
}

/** Строки функции из `vacancy_match_lead`: те же условия, но без чтения других таблиц. */
function leadRows(input: SemanticMatchQueryInput, code: FunctionCode): QueryPart {
  const excluded = excludedFunctionCodesFor(input.functionCodes);
  const geography = buildGeographyFilter(input.geography, true, 's');
  const named = excluded.filter((item) => item === 'sales' || item === 'marketing');
  return {
    sql: `SELECT s.id AS id, s.semantic_ms AS p, s.is_remote AS remote, 1 AS target
    FROM ${MATCH_LEAD_TABLE} s
    WHERE s.function_code = ? ${levelFilterOf(input, 0)}
      ${excluded.map(() => 'AND instr(s.codes, ?) = 0').join(' ')} ${buildExcludedTitleFilter(named)}
      ${geography.sql}
      AND s.semantic_ms BETWEEN ? AND ? AND s.published_ms BETWEEN ? AND ?
      AND s.expired = 0 AND s.is_active = 1`,
    params: [
      code,
      ...levelParamsOf(input, code).slice(0, 2),
      ...gradeParams(input),
      ...excluded.map(leadCode),
      ...geography.params,
      ...freshParams(input),
    ],
  };
}

/**
 * Названная роль специалиста лежит ниже ступени таблицы: её строки добираются по индексу функции.
 * Остальное читается подряд из `vacancy_match_lead`.
 */
function leadBranch(
  input: SemanticMatchQueryInput,
  code: FunctionCode,
  placeOrder: string,
): QueryPart {
  const rows = leadRows(input, code);
  const [floor, , , ...titles] = levelParamsOf(input, code);
  const specialists = titles.length
    ? semanticBranch(input, code, '', {
        sql: `AND s.level_rank < ? AND (${titles.map(() => 'instr(s.title_key, ?) > 0').join(' OR ')})
        ${input.gradeRange ? GRADE_FILTER : ''}`,
        params: [floor!, ...titles, ...gradeParams(input)],
      })
    : null;
  const all = specialists
    ? `${rows.sql} UNION ALL SELECT id, p, remote, target FROM (${specialists.sql})`
    : rows.sql;
  return {
    sql: `SELECT *, ROW_NUMBER() OVER (ORDER BY ${placeOrder}p DESC, id ASC) AS place FROM (
    SELECT * FROM (${all}) ORDER BY p DESC, id ASC LIMIT ?
  )`,
    params: [...rows.params, ...(specialists?.params ?? []), input.limit],
  };
}

export function buildSemanticMatchQuery(input: SemanticMatchQueryInput): {
  sql: string;
  params: SQLInputValue[];
} {
  const remoteOrder = '(CASE WHEN remote = 1 THEN 1 ELSE 0 END)';
  const remoteSelectionOrder = input.preferRemote ? `${remoteOrder} DESC, ` : '';
  const branch = readsLeadTable(input) ? leadBranch : semanticBranch;
  const branches = queryFunctionCodesFor(input.functionCodes).map((code) =>
    branch(input, code, remoteSelectionOrder),
  );
  // Предел делится по очереди между функциями: строка берётся по её месту внутри
  // своей функции. Сплошная сортировка по удалёнке и дате отдавала окно массовой
  // функции (04.11: 4000 из 4000 удалённых, у роли руководителя 33 строки из 184).
  // Ниже предела набор тот же, а порядок задаёт внешний ORDER BY.
  const sql = `WITH candidates AS (${branches.map((part) => part.sql).join('\nUNION ALL\n')}),
    selected AS (
      SELECT id, max(p) AS p, max(${remoteOrder}) AS r, max(target) AS t, min(place) AS place
      FROM candidates
      GROUP BY id
      ORDER BY t DESC, place ASC, p DESC
      LIMIT ?
    ) SELECT ${projectionOf(input)} sel
      WHERE sel.projection IS NOT NULL
      ORDER BY sel.t DESC, ${input.preferRemote ? 'sel.r DESC, ' : ''}sel.p DESC, sel.id ASC`;
  return { sql, params: [...branches.flatMap((part) => part.params), input.limit] };
}
