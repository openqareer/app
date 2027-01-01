import { publicCatalogEntrySql } from './catalogTextHidden';

export interface CatalogListingRow {
  readonly place_slug: string;
  readonly place_label: string;
  readonly role_slug: string | null;
  readonly role_label: string | null;
  readonly role_title: string | null;
  readonly count: number;
  /** B978: число по главному городу; есть, только когда `count` дополнен остальными городами. */
  readonly main_count?: number;
}

/** Меньше карточек — страницы места или места с ролью нет. */
export const MIN_LISTING_CARDS = 3;

/** preferredRoleTitle: a Russian title first, then the shortest. */
export const PREFERRED_ROLE_TITLE_SQL = `substr(min(CASE WHEN title GLOB '[А-ЯЁа-яё]*' THEN '0' ELSE '1' END
                           || printf('%05d', length(title)) || title), 7)`;

/** Весь список мест и мест с ролями одним оператором: база в памяти и первый запрос до обслуживания. */
export const CATALOG_LISTINGS_SQL =
  (): string => `SELECT place_slug, max(place_label) AS place_label,
                NULL AS role_slug, NULL AS role_label, NULL AS role_title,
                count(*) AS count
           FROM catalog_entries
          WHERE ${publicCatalogEntrySql()} AND place_slug IS NOT NULL
          GROUP BY place_slug
         HAVING count(*) >= ${MIN_LISTING_CARDS}
          UNION ALL
         SELECT place_slug, max(place_label) AS place_label,
                role_slug, max(role_label) AS role_label,
                ${PREFERRED_ROLE_TITLE_SQL} AS role_title,
                count(*) AS count
           FROM catalog_entries
          WHERE ${publicCatalogEntrySql()}
            AND place_slug IS NOT NULL AND role_slug IS NOT NULL
          GROUP BY place_slug, role_slug
         HAVING count(*) >= ${MIN_LISTING_CARDS}
          ORDER BY count DESC, place_slug ASC, role_slug ASC`;
