/**
 * B879: все участники сохранённых склеек — одним запросом на всю подборку или страницу, по
 * индексу `vacancy_cluster_keys`. Запись одиночной вакансии не читается вовсе.
 */

/** Участник склейки, в которой состоит `seed`: только то, что нужно, чтобы назвать его город. */
export interface ClusterSibling {
  /** Записи из запроса, рядом с которыми стоит эта: каждая запись читается один раз. */
  readonly seeds: readonly string[];
  readonly id: string;
  readonly title: string;
  readonly company: string;
  readonly location?: string | null;
}

/** Ключей у склейки больше — заведомо ложная: такую не разворачиваем. */
const MAX_CLUSTER_KEYS = 400;

/**
 * `?1` — записи, чьих соседей ищем; `?2` — записи, которые прочитать и без соседей.
 * Соседняя пара даёт и собственную запись `seed`. Снятые и архивные записи не возвращаются.
 */
export const CLUSTER_SIBLINGS_SQL = `WITH sib AS MATERIALIZED (
  SELECT s.value AS seed, m.key AS id
  FROM json_each(?1) s
  CROSS JOIN vacancy_cluster_keys k ON k.kind = 'member' AND k.key = s.value
  CROSS JOIN vacancy_cluster_keys m
    ON m.cluster_id = k.cluster_id AND m.kind = 'member' AND m.key <> s.value
  -- ссылки тоже ключи участника: соседом считается только другая запись пула
  CROSS JOIN vacancy_pool_index o ON o.id = m.key
  WHERE (SELECT COUNT(*) FROM (SELECT 1 FROM vacancy_cluster_keys x
    WHERE x.cluster_id = k.cluster_id AND x.kind = 'member' LIMIT ${MAX_CLUSTER_KEYS + 1}))
    <= ${MAX_CLUSTER_KEYS}
), wanted AS (
  SELECT seed, id FROM sib
  UNION SELECT seed, seed FROM sib
  UNION SELECT value, value FROM json_each(?2)
), grouped AS MATERIALIZED (
  SELECT id, json_group_array(seed) AS seeds FROM wanted GROUP BY id
)
SELECT json_object('seeds', json(w.seeds), 'id', w.id,
  'title', json_extract(p.payload, '$.title'),
  'company', json_extract(p.payload, '$.company'),
  'location', json_extract(p.payload, '$.location')) AS payload
FROM grouped w
CROSS JOIN vacancy_pool_index i ON i.id = w.id AND i.expired = 0
CROSS JOIN vacancy_pool p ON p.id = i.id
WHERE json_extract(p.payload, '$.status') = 'active'`;

export const clusterSiblingsParams = (
  seeds: readonly string[],
  own: readonly string[],
): string[] => [JSON.stringify(seeds), JSON.stringify(own)];

export const parseClusterSiblings = (rows: readonly { payload: string }[]): ClusterSibling[] =>
  rows.map((row) => JSON.parse(row.payload) as ClusterSibling);
