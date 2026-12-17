/**
 * B879: участники склеек, называющие их города, — одним запросом на всю подборку или страницу,
 * из готовых таблиц `cityPlacesTable`.
 */

/** Участник склейки, в которой состоит `seed`: только то, что нужно, чтобы назвать его город. */
export interface ClusterSibling {
  /** Записи из запроса, рядом с которыми стоит эта. */
  readonly seeds: readonly string[];
  readonly id: string;
  readonly title: string;
  readonly company: string;
  readonly location?: string | null;
}

/** `?1` — записи, чьи склейки ищем; `?2` — записи, которые прочитать и без склейки. */
export const CLUSTER_SIBLINGS_SQL = `WITH hit AS MATERIALIZED (
  SELECT m.cluster_id AS cluster_id, m.opening AS opening, json_group_array(s.value) AS seeds
  FROM json_each(?1) s
  CROSS JOIN vacancy_city_members m ON m.record_id = s.value
  GROUP BY m.cluster_id, m.opening
)
SELECT json_object('seeds', json(h.seeds),
  'id', json_extract(r.value, '$[0]'),
  'title', c.title,
  'company', c.company,
  'location', json_extract(r.value, '$[1]')) AS payload
FROM hit h
CROSS JOIN vacancy_city_places c ON c.cluster_id = h.cluster_id AND c.opening = h.opening
CROSS JOIN json_each(c.places) r
UNION ALL
SELECT json_object('seeds', json_array(o.value), 'id', p.id,
  'title', json_extract(p.payload, '$.title'),
  'company', json_extract(p.payload, '$.company'),
  'location', json_extract(p.payload, '$.location'))
FROM json_each(?2) o
CROSS JOIN vacancy_pool_index i ON i.id = o.value AND i.expired = 0
CROSS JOIN vacancy_pool p ON p.id = i.id
WHERE json_extract(p.payload, '$.status') = 'active'`;

export const clusterSiblingsParams = (
  seeds: readonly string[],
  own: readonly string[],
): string[] => [JSON.stringify(seeds), JSON.stringify(own)];

export const parseClusterSiblings = (rows: readonly { payload: string }[]): ClusterSibling[] =>
  rows.map((row) => JSON.parse(row.payload) as ClusterSibling);
