/**
 * B878: вакансии, на которые ссылается что-то у людей. Их чистка не трогает.
 * Ссылки в зашифрованных полях и односторонние токены (`vacancy_fit_answers`,
 * `vacancy_fit_own_rows`) отсюда не видны — у них от вакансии остаётся карточка.
 * `vacancy_subscription_items.vacancy_id` в список не входит: он ссылается на
 * таблицу `vacancies`, а не на пул.
 * `vacancy_hidden` тоже не входит: компанию скрывает служебная задача, а не человек; строку
 * скрытия чистка не трогает, а приём отказывает вычищенной скрытой (B891).
 */
import type { DatabaseSync } from 'node:sqlite';
import { sourceMemberKey } from './vacancyDeduplicator';

export const PEOPLE_REFERENCES: readonly (readonly [table: string, column: string])[] = [
  ['applications', 'cluster_id'],
  ['vacancy_applications', 'cluster_id'],
  ['vacancy_skips', 'cluster_id'],
  ['candidate_auto_apply_queue', 'cluster_id'],
  ['manual_apply_queue', 'vacancy_id'],
  ['hh_apply_attempts', 'vacancy_id'],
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

interface ClusterSources {
  readonly sources?: readonly { readonly sourceId?: string; readonly externalId?: string }[];
}

export function missingReferenceTables(database: DatabaseSync): string[] {
  const exists = database.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?");
  return PEOPLE_REFERENCES.map(([table]) => table).filter((table) => !exists.get(table));
}

function presentReferences(database: DatabaseSync) {
  const missing = new Set(missingReferenceTables(database));
  return PEOPLE_REFERENCES.filter(([table]) => !missing.has(table));
}

/** Ссылка на кластер держит и всех его участников: карточка читает любого из них. */
function clusterMembers(database: DatabaseSync, clusterIds: readonly string[]): string[] {
  const read = database.prepare('SELECT cluster_json FROM vacancy_clusters WHERE id = ?');
  return clusterIds.flatMap((id) => {
    const row = read.get(id) as { cluster_json: string } | undefined;
    if (!row) return [];
    const cluster = JSON.parse(row.cluster_json) as ClusterSources;
    return (cluster.sources ?? []).flatMap((source) => sourceMemberKey(source) ?? []);
  });
}

export function peopleReferencedIds(database: DatabaseSync): ReadonlySet<string> {
  const values = presentReferences(database).flatMap(([table, column]) =>
    (
      database
        .prepare(`SELECT DISTINCT ${column} AS id FROM ${table} WHERE ${column} IS NOT NULL`)
        .all() as { id: string }[]
    ).map((row) => String(row.id)),
  );
  const clusterIds = values.filter((value) => value.startsWith(CLUSTER_PREFIX));
  return new Set([
    ...values,
    ...clusterIds.map((value) => value.slice(CLUSTER_PREFIX.length)),
    // Отклики на hh хранят номер вакансии без имени источника.
    ...values.filter((value) => /^\d+$/u.test(value)).map((value) => HH_PREFIX + value),
    ...clusterMembers(database, clusterIds),
  ]);
}

/** Как ссылка на эту вакансию может выглядеть в данных людей. */
function referenceForms(id: string): string[] {
  const hh = id.startsWith(HH_PREFIX) ? [id.slice(HH_PREFIX.length)] : [];
  return [id, CLUSTER_PREFIX + id, ...hh];
}

/** Прямые ссылки на порцию — перепроверка уже под блокировкой записи. */
export function directlyReferenced(
  database: DatabaseSync,
  ids: readonly string[],
): ReadonlySet<string> {
  const owner = new Map(ids.flatMap((id) => referenceForms(id).map((form) => [form, id])));
  const forms = JSON.stringify([...owner.keys()]);
  return new Set(
    presentReferences(database).flatMap(([table, column]) =>
      (
        database
          .prepare(
            `SELECT ${column} AS id FROM ${table}
              WHERE ${column} IN (SELECT value FROM json_each(?))`,
          )
          .all(forms) as { id: string }[]
      ).map((row) => owner.get(String(row.id))!),
    ),
  );
}
