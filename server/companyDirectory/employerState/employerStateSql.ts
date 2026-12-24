/**
 * B910: the one state of every directory company, in one query. No imports: the read-only census
 * script (`sostoyaniya.sh` next to the block's measurements) runs this same text on production.
 */
export interface EmployerStateInfo {
  readonly title: string;
  readonly reason: string;
  readonly next: string;
}

export type EmployerState =
  | 'reading_open'
  | 'reading_empty'
  | 'connected_unread'
  | 'connected_error'
  | 'via_hh'
  | 'board_not_started'
  | 'board_shared'
  | 'owner_unconfirmed'
  | 'site_only'
  | 'platforms_only'
  | 'no_address'
  | 'hidden';

export const EMPLOYER_STATES: Readonly<Record<EmployerState, EmployerStateInfo>> = {
  reading_open: {
    title: 'Читается, вакансии есть',
    reason: 'Последнее чтение источника прошло, есть открытые вакансии.',
    next: 'Ничего: читать по расписанию.',
  },
  reading_empty: {
    title: 'Читается, вакансий сейчас нет',
    reason: 'Последнее чтение источника прошло, открытых вакансий нет.',
    next: 'Ничего: читать по расписанию.',
  },
  connected_unread: {
    title: 'Подключён, ещё не читан',
    reason: 'Источник заведён, но ни одного чтения не было.',
    next: 'Дождаться очереди чтения.',
  },
  connected_error: {
    title: 'Подключён, чтение с ошибкой',
    reason: 'Последнее чтение источника не прошло или прошло частично.',
    next: 'Разобрать ошибку источника.',
  },
  via_hh: {
    title: 'Через hh.ru',
    reason: 'Известен работодатель на hh.ru, своего источника нет.',
    next: 'Найти сайт или доску работодателя.',
  },
  board_not_started: {
    title: 'Доска известна, источник не заведён',
    reason: 'Адрес доски записан, в опросе её нет.',
    next: 'Завести источник в суточной норме новых досок.',
  },
  board_shared: {
    title: 'Доска общая для сети',
    reason: 'На одну доску ведут карточки нескольких компаний.',
    next: 'Искать точку в вакансиях доски; доску сети ей не приписывать.',
  },
  owner_unconfirmed: {
    title: 'Владелец доски не подтверждён',
    reason: 'Доска читается под другой карточкой, и проверка владельца не пройдена.',
    next: 'Сверить название на самой доске.',
  },
  site_only: {
    title: 'Известен только сайт',
    reason: 'Есть сайт или страница вакансий, источника нет.',
    next: 'Проверить сайт поиском страницы вакансий.',
  },
  platforms_only: {
    title: 'Известны только площадки',
    reason: 'Есть только ссылки на площадки вакансий или соцсеть.',
    next: 'Найти сайт по названию.',
  },
  no_address: {
    title: 'Адреса нет',
    reason: 'Ни сайта, ни доски, ни площадки.',
    next: 'Найти сайт по названию, в последнюю очередь.',
  },
  hidden: {
    title: 'Скрыт',
    reason: 'Запись скрыта или объединена с другой.',
    next: 'Ничего.',
  },
};

const RANK = `MIN(CASE WHEN s.last_status = 'healthy' AND s.items_active_total > 0 THEN 1
      WHEN s.last_status = 'healthy' THEN 2 WHEN s.last_sync_at IS NULL THEN 3 ELSE 4 END)`;
const OWN = `(SELECT ${RANK} FROM company_placement p LEFT JOIN vacancy_source_state s ON s.source_id = p.source_id
      WHERE p.company_key = c.company_key AND p.source_id IS NOT NULL)`;
const LINKED = `(SELECT ${RANK} FROM company_board_link l JOIN vacancy_source_state s ON s.source_id = l.source_id
      WHERE l.company_key = c.company_key AND l.kind = 'same_company')`;
const PLACED = (test: string): string =>
  `EXISTS (SELECT 1 FROM company_placement p WHERE p.company_key = c.company_key AND ${test})`;
const FILLED = (column: string): string => `COALESCE(c.${column}, '') <> ''`;

/** 1 not in the poll, 2 shared by several companies, 3 read under a card nobody confirmed. */
const boardRank = (id: string, candidate = '0'): string =>
  `MIN(CASE WHEN ${candidate} THEN 3
      WHEN NOT EXISTS (SELECT 1 FROM vacancy_source_state s WHERE s.source_id = ${id}) THEN 1
      WHEN EXISTS (SELECT 1 FROM company_board_shared b WHERE b.source_id = ${id}) THEN 2 ELSE 3 END)`;

/** The SQL twin of `atsBoardSourceId`: three platforms name the source by a part of the address. */
export function boardSourceIdSql(provider: string, slug: string): string {
  const tail = `substr(${slug}, instr(${slug}, '/') + 1)`;
  return `('ats-' || ${provider} || '-' || CASE ${provider}
      WHEN 'ukgready' THEN ${tail}
      WHEN 'dayforce' THEN CASE instr(${tail}, '/') WHEN 0 THEN ${slug}
        ELSE substr(${slug}, 1, instr(${slug}, '/') + instr(${tail}, '/') - 1) END
      WHEN 'gusto' THEN lower(substr(${slug}, -36)) ELSE ${slug} END)`;
}

/**
 * Rows `company_key, state` for keys in (`:from`, `:to`]. `cards` is false while the collected
 * FreeHire tables do not exist. `LIMIT -1` keeps the source rank computed once per company.
 */
export function employerStateSql({ cards }: { readonly cards: boolean }): string {
  // Unary plus: `source_id` is unique, so without statistics SQLite takes `IS NULL` for one row.
  const placedBoard = `(SELECT ${boardRank(boardSourceIdSql('p.provider', 'p.slug'), "p.type = 'ats_candidate'")}
      FROM company_placement p WHERE p.company_key = c.company_key AND +p.source_id IS NULL
        AND p.type IN ('ats', 'ats_candidate') AND p.provider IS NOT NULL AND p.slug <> '')`;
  const cardBoard = cards
    ? `(SELECT ${boardRank(boardSourceIdSql('o.provider', 'o.identity'))}
      FROM freehire_source_cards f JOIN freehire_source_observations o ON o.slug = f.slug AND o.kind = 'board'
      WHERE f.company_key = c.company_key)`
    : 'NULL';
  // `links` counts the addresses collected from the card; reading the addresses themselves is far slower.
  const platforms = cards
    ? `EXISTS (SELECT 1 FROM freehire_source_cards f WHERE f.company_key = c.company_key AND f.links > 0)`
    : '0';
  return `SELECT company_key, CASE
    WHEN status = 'hidden' THEN 'hidden'
    WHEN source = 1 THEN 'reading_open'
    WHEN source = 2 THEN 'reading_empty'
    WHEN source = 3 THEN 'connected_unread'
    WHEN source = 4 THEN 'connected_error'
    WHEN rest IS NULL THEN 'no_address' ELSE rest END AS state
  FROM (SELECT c.company_key, c.status, source, CASE WHEN source < 9 OR c.status = 'hidden' THEN NULL
      WHEN ${PLACED("p.provider = 'hh'")} THEN 'via_hh'
      ELSE COALESCE(
        CASE COALESCE(${placedBoard}, ${cardBoard})
          WHEN 1 THEN 'board_not_started' WHEN 2 THEN 'board_shared' WHEN 3 THEN 'owner_unconfirmed' END,
        CASE WHEN ${FILLED('website_url')} OR ${FILLED('careers_url')} OR ${PLACED("p.type = 'employer_site'")}
          THEN 'site_only'
          WHEN ${FILLED('linkedin_url')} OR ${FILLED('linkedin_org_id')} OR ${PLACED('1')} OR ${platforms}
          THEN 'platforms_only' END) END AS rest
    FROM (SELECT c.*, MIN(COALESCE(${OWN}, 9), COALESCE(${LINKED}, 9)) AS source FROM (
      SELECT company_key, status, website_url, careers_url, linkedin_url, linkedin_org_id FROM company_directory
      WHERE company_key > :from AND company_key <= :to) c LIMIT -1) c)`;
}
