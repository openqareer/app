import { t } from '../../../../../shared/i18n/t';
import { vacancySourceDisplayName } from '../../../../../shared/vacancySourceLabel';

/** Как площадка называется для кандидата. Внутренние коды источников на экран не выходят. */
export interface Platform {
  /** «hh.ru», «LinkedIn», «сайт компании». */
  readonly label: string;
  /** Отклик ушёл не через площадку вакансий, а на сайте работодателя. */
  readonly site: boolean;
}

const known = (): readonly (readonly [RegExp, string])[] => [
  [/^hh(\.ru)?(?:[-._].*)?$/u, 'hh.ru'],
  [/^indeed/u, 'Indeed'],
  [/^linkedin/u, 'LinkedIn'],
  [/^telegram/u, 'Telegram'],
  [/^remotive$/u, 'Remotive'],
  [/^trudvsem$/u, t('ТрудВсем')],
  [/^himalayas/u, 'Himalayas'],
];
/** Коды freehire «src-fh-…»: из них площадки вакансий — эти, остальные — карьерные сайты компаний. */
const FREEHIRE = /^fh[-._](.+)$/u;
const freehirePlatforms = (): ReadonlyMap<string, string> => new Map([
  ['getmatch', 'Getmatch'],
  ['habr-career', t('Хабр Карьера')],
]);
const companySite = (): Platform => ({ label: t('сайт компании'), site: true });
/**
 * Внутренние обозначения источника: доска работодателя (`ats-ashby-snowflake`), тип чтения
 * (`json_api`, `rss`, `html`), ручная карточка. Всё это для кандидата — «сайт компании».
 */
const INTERNAL =
  /^(?:ats[-._]|cluster[-._]|direct[-._]|site[-._]|company[-_]site$|json[-_]?api$|rss$|html$|manual$|other$|unknown$)/u;

export function platformOf(source: string | null | undefined): Platform {
  const raw = (source ?? '').trim();
  if (!raw) return companySite();
  // Пометка в скобках («hh.ru (страница поиска)») — внутреннее различие сбора, её убираем первой.
  const name = vacancySourceDisplayName(raw);
  // Коды сбора «src-hh-search», «src-indeed»: приставка — внутреннее имя канала, не площадка.
  const lower = name.toLowerCase().replace(/^src[-._]/u, '');
  const feed = FREEHIRE.exec(lower)?.[1];
  if (feed) {
    const label = freehirePlatforms().get(feed);
    return label ? { label, site: false } : companySite();
  }
  if (INTERNAL.test(lower)) return companySite();
  const match = known().find(([pattern]) => pattern.test(lower));
  if (match) return { label: match[1], site: false };
  const bare = name.replace(/^src[-._]/iu, '');
  return { label: bare.charAt(0).toUpperCase() + bare.slice(1), site: false };
}

interface PlacedVacancy {
  readonly clusterId?: string | null;
  readonly vacancy?: { readonly source?: string; readonly company?: string } | null;
}

const ATS_CLUSTER = /^cluster-ats[-._]/u;

/**
 * Площадка отклика. Доски работодателей называют источник именем компании («Q-Tech»): это сайт
 * компании, а не площадка (B801).
 */
export function responsePlatform({ clusterId, vacancy }: PlacedVacancy): Platform {
  const platform = platformOf(vacancy?.source);
  if (platform.site || known().some(([, label]) => label === platform.label)) return platform;
  const same = platform.label.toLowerCase() === vacancy?.company?.trim().toLowerCase();
  const listed = [...freehirePlatforms().values()].includes(platform.label);
  return !listed && (same || ATS_CLUSTER.test(clusterId ?? '')) ? companySite() : platform;
}

/** «через hh.ru», «через сайт компании». */
export function viaPlatform(platform: Platform): string {
  return platform.site
    ? t('через сайт компании')
    : t('через {platform}', { platform: platform.label });
}

/** «на hh.ru», «на сайте компании». */
export function onPlatform(platform: Platform): string {
  return platform.site
    ? t('на сайте компании')
    : t('на {platform}', { platform: platform.label });
}

/** «Вакансия на hh.ru», «Вакансия на сайте компании». */
export function vacancyOn(platform: Platform): string {
  return platform.site
    ? t('Вакансия на сайте компании')
    : t('Вакансия на {platform}', { platform: platform.label });
}

/** Заголовок шага отправки: «с hh.ru», «на сайте компании». */
export function sendFrom(platform: Platform): string {
  return platform.site
    ? t('на сайте компании')
    : t('с {platform}', { platform: platform.label });
}
