/**
 * B878: вакансии, на которые ссылается что-то у людей. Их чистка не трогает.
 * Сохранённая вакансия — строка `applications` со стадией `saved`, своей таблицы у неё нет.
 * Ссылки в зашифрованных полях и односторонние токены (`vacancy_fit_answers`,
 * `vacancy_fit_own_rows`) отсюда не видны — у них от вакансии остаётся карточка.
 * `vacancy_subscription_items.vacancy_id` в список не входит: он ссылается на
 * таблицу `vacancies`, а не на пул.
 * `vacancy_hidden` тоже не входит: компанию скрывает служебная задача, а не человек; строку
 * скрытия чистка не трогает, а приём отказывает вычищенной скрытой (B891).
 */
import type { DatabaseSync } from 'node:sqlite';

export const PEOPLE_REFERENCES: readonly (readonly [table: string, column: string])[] = [
  ['applications', 'cluster_id'],
  ['vacancy_applications', 'cluster_id'],
  ['vacancy_skips', 'cluster_id'],
  ['candidate_auto_apply_queue', 'cluster_id'],
  ['manual_apply_queue', 'vacancy_id'],
  ['hh_apply_attempts', 'vacancy_id'],
  // Карточка, с которой откликнулись на hh: её запись может быть от другой площадки.
  ['hh_apply_attempt_cards', 'card_id'],
  ['application_questionnaires', 'vacancy_id'],
  ['candidate_resume_edit_choices', 'vacancy_id'],
  ['candidate_contact_messages', 'vacancy_id'],
  ['recruiter_contacts', 'vacancy_id'],
  ['recruiter_contact_jobs', 'vacancy_id'],
  ['text_variants', 'subject_id'],
  ['message_stages', 'subject_id'],
  ['turn_stages', 'subject_id'],
];

const CLUSTER_PREFIX = 'cluster-';
const HH_PREFIX = 'src-hh-search:';

export function missingReferenceTables(database: DatabaseSync): string[] {
  const exists = database.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?");
  return PEOPLE_REFERENCES.map(([table]) => table).filter((table) => !exists.get(table));
}

function presentReferences(database: DatabaseSync) {
  const missing = new Set(missingReferenceTables(database));
  return PEOPLE_REFERENCES.filter(([table]) => !missing.has(table));
}

/** Больше участников — карточка большая. */
const LARGE_CARD_MEMBERS = 200;

/** Как ссылка на эту вакансию может выглядеть в данных людей. */
function referenceForms(id: string): string[] {
  const hh = id.startsWith(HH_PREFIX) ? [id.slice(HH_PREFIX.length)] : [];
  return [id, CLUSTER_PREFIX + id, ...hh];
}

/** Какие из этих ссылок стоят у людей. */
function usedForms(database: DatabaseSync, forms: readonly string[]): string[] {
  const asked = JSON.stringify(forms);
  return presentReferences(database).flatMap(([table, column]) =>
    (
      database
        .prepare(
          `SELECT DISTINCT ${column} AS id FROM ${table}
            WHERE ${column} IN (SELECT value FROM json_each(?))`,
        )
        .all(asked) as { id: string }[]
    ).map((row) => String(row.id)),
  );
}

/** Записи, на которые люди ссылаются прямо: по id, по карточке с этим id или по номеру hh. */
export function directlyReferenced(
  database: DatabaseSync,
  ids: readonly string[],
): ReadonlySet<string> {
  const owner = new Map(ids.flatMap((id) => referenceForms(id).map((form) => [form, id])));
  return new Set(usedForms(database, [...owner.keys()]).map((form) => owner.get(form)!));
}

/** Карточки, в которых состоят записи. */
function cardsOf(database: DatabaseSync, ids: readonly string[]): { id: string; card: string }[] {
  return database
    .prepare(
      `SELECT k.key AS id, k.cluster_id AS card FROM json_each(?) j
         CROSS JOIN vacancy_cluster_keys k ON k.kind = 'member' AND k.key = j.value`,
    )
    .all(JSON.stringify(ids)) as { id: string; card: string }[];
}

/**
 * Записи карточек, где участников больше `LARGE_CARD_MEMBERS`: удаление каждого участника
 * заставляет разбирать карточку заново, а на проде есть карточка в 22 МБ. Адреса страниц лежат в
 * тех же ключах и начинаются с `http`: они не участники.
 */
export function inLargeCards(database: DatabaseSync, ids: readonly string[]): ReadonlySet<string> {
  const some = (range: string) =>
    `(SELECT count(*) FROM (SELECT 1 FROM vacancy_cluster_keys
        WHERE cluster_id = ?1 AND kind = 'member' AND ${range} LIMIT ${LARGE_CARD_MEMBERS + 1}))`;
  const members = database.prepare(
    `SELECT ${some("key < 'http'")} + ${some("key >= 'httq'")} AS n`,
  );
  const cards = cardsOf(database, ids);
  const large = new Set(
    [...new Set(cards.map(({ card }) => card))].filter(
      (card) => (members.get(card) as { n: number }).n > LARGE_CARD_MEMBERS,
    ),
  );
  return new Set(cards.filter(({ card }) => large.has(card)).map(({ id }) => id));
}

/**
 * Отклики без ссылки на вакансию: их заводит `POST /applications` без `clusterId` («через
 * рекрутера», оффер). Откуда вакансия, сказано только в зашифрованном снимке.
 */
export function unlinkedApplications(database: DatabaseSync): number {
  if (missingReferenceTables(database).includes('applications')) return 0;
  const { n } = database
    .prepare('SELECT count(*) AS n FROM applications WHERE cluster_id IS NULL')
    .get() as { n: number };
  return n;
}

/**
 * То же и через склейку: ссылка на карточку держит всех её участников, карточка читает любого.
 * Участники ищутся по ключам от записи к склейке: разбирать `cluster_json` пришлось бы целиком,
 * а на проде есть карточка в 22 МБ.
 */
export function referencedByPeople(
  database: DatabaseSync,
  ids: readonly string[],
): ReadonlySet<string> {
  if (ids.length === 0) return new Set();
  const cards = cardsOf(database, ids);
  const used = new Set(usedForms(database, [...new Set(cards.map(({ card }) => card))]));
  return new Set([
    ...directlyReferenced(database, ids),
    ...cards.filter(({ card }) => used.has(card)).map(({ id }) => id),
  ]);
}

/** Ключи участников заведены у всех склеек: иначе `referencedByPeople` видит не всё. */
export function memberKeysReady(database: DatabaseSync): boolean {
  const state = database
    .prepare('SELECT completed FROM cluster_keys_backfill_state WHERE id = 1')
    .get() as { completed: number } | undefined;
  return state?.completed === 1;
}
