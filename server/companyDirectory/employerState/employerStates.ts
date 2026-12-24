/** B910: the words for the state of a source and of a company; the numbers come from the SQL next door. */
export type SourceState =
  | 'reading'
  | 'partial'
  | 'unread'
  | 'stopped'
  | 'not_started'
  | 'unconfirmed'
  | 'no_connector'
  | 'closed';

export const SOURCE_STATES: Readonly<Record<SourceState, string>> = {
  reading: 'Читаем',
  partial: 'Читаем не всю площадку',
  unread: 'Заведён, ещё не читан',
  stopped: 'Читатель есть, чтение стоит',
  not_started: 'Доска известна, в опрос не заведена',
  unconfirmed: 'Связь не подтверждена',
  no_connector: 'Коннектора нет',
  closed: 'Закрыт проверкой или отказом',
};

export interface EmployerStateInfo {
  readonly title: string;
  readonly reason: string;
  readonly next: string;
}

export type EmployerState =
  | 'reading_open'
  | 'reading_empty'
  | 'reading_platform'
  | 'connected_unread'
  | 'connected_error'
  | 'connected_stale'
  | 'connected_off'
  | 'platform_partial'
  | 'board_not_started'
  | 'board_shared'
  | 'owner_unconfirmed'
  | 'platform_stopped'
  | 'board_unknown'
  | 'no_connector'
  | 'platform_closed'
  | 'site_only'
  | 'no_source'
  | 'hidden';

export const EMPLOYER_STATES: Readonly<Record<EmployerState, EmployerStateInfo>> = {
  reading_open: {
    title: 'Подключена, вакансии есть',
    reason: 'Последнее чтение своего источника прошло, есть открытые вакансии.',
    next: 'Ничего: читать по расписанию.',
  },
  reading_empty: {
    title: 'Подключена, вакансий сейчас нет',
    reason: 'Последнее чтение своего источника прошло, открытых вакансий нет.',
    next: 'Ничего: читать по расписанию.',
  },
  reading_platform: {
    title: 'Подключена через площадку',
    reason: 'Площадка из карточки читается целиком.',
    next: 'Ничего: читать по расписанию.',
  },
  connected_unread: {
    title: 'Источник заведён, ещё не читан',
    reason: 'Ни одного чтения не было.',
    next: 'Дождаться очереди чтения.',
  },
  connected_error: {
    title: 'Источник заведён, чтение с ошибкой',
    reason: 'Последнее чтение не прошло или прошло частично.',
    next: 'Разобрать ошибку источника.',
  },
  connected_stale: {
    title: 'Источник заведён, чтение стоит',
    reason: 'Последнее чтение прошло, но с него больше семи суток.',
    next: 'Проверить очередь чтения источника.',
  },
  connected_off: {
    title: 'Источник выключен',
    reason: 'Чтение источника выключено в админке.',
    next: 'Ничего: включить, когда понадобится.',
  },
  platform_partial: {
    title: 'Площадка читается не вся',
    reason: 'Источник на площадке, с которой берём только часть вакансий.',
    next: 'Довести чтение площадки до полного.',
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
    title: 'Связь с доской не подтверждена',
    reason: 'Доска читается под другой карточкой, проверка владельца не пройдена.',
    next: 'Сверить название на самой доске.',
  },
  platform_stopped: {
    title: 'Чтение площадки стоит',
    reason: 'Читатель площадки есть, последнее чтение с ошибкой или старше четырёх суток.',
    next: 'Восстановить чтение площадки.',
  },
  board_unknown: {
    title: 'Платформа читается, доска компании не определена',
    reason: 'В карточке есть метка платформы, адреса доски нет.',
    next: 'Определить доску по ссылке-примеру.',
  },
  no_connector: {
    title: 'Источник размечен, коннектора нет',
    reason: 'Все известные источники на площадках, которые мы ещё не читаем.',
    next: 'Подключить площадку.',
  },
  platform_closed: {
    title: 'Источник закрыт проверкой',
    reason: 'Все известные источники отвечают отказом или проверкой.',
    next: 'Искать официальный доступ к площадке; проверку не обходить.',
  },
  site_only: {
    title: 'Известен только сайт',
    reason: 'Есть сайт или страница вакансий, источника нет.',
    next: 'Прочитать страницу вакансий по известному адресу.',
  },
  no_source: {
    title: 'Источника нет',
    reason: 'Ни одной метки FreeHire и ни одного другого адреса.',
    next: 'Ничего: ждать новой карточки.',
  },
  hidden: {
    title: 'Скрыт',
    reason: 'Запись скрыта или объединена с другой.',
    next: 'Ничего.',
  },
};
