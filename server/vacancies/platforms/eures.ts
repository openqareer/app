import type { FeedClient } from '../freehire/feedClient';
import { asArray, fromEpochMilliseconds, record, text } from '../jsonVacancyRecord';
import { isCancelled, mailto, platformVacancy, sections, worthDetail } from './build';
import type { PlatformPlan } from './partitionReader';
import { countriesOf, hasCountryCodes, placesOf } from './euresPlace';

/**
 * EURES (europa.eu/eures): поиск и карточка портала без ключа. Один запрос отдаёт не больше
 * 10 000 записей (200 страниц по 50), всего записей около 1,9 млн. Часть — страна, крупная страна
 * дробится по группам ISCO. Что не влезает и так, читается только свежим краем: обход помечается
 * неполным и ничего не снимает.
 */
const API = 'https://europa.eu/eures/api/jv-searchengine/public';
const PUBLIC = 'https://europa.eu/eures/portal/jv-se/jv-details/';
const PAGE = 50;
const MAX_PAGES = 200;
const SEARCH_ATTEMPTS = 3;
const RETRY_PAUSE_MS = 3_000;

const COUNTRIES = [
  'at',
  'be',
  'bg',
  'ch',
  'cy',
  'cz',
  'de',
  'dk',
  'ee',
  'el',
  'es',
  'fi',
  'fr',
  'hr',
  'hu',
  'ie',
  'is',
  'it',
  'li',
  'lt',
  'lu',
  'lv',
  'mt',
  'nl',
  'no',
  'pl',
  'pt',
  'ro',
  'se',
  'si',
  'sk',
];

const ISCO_SUBMAJOR = [
  '01',
  '02',
  '03',
  '11',
  '12',
  '13',
  '14',
  '21',
  '22',
  '23',
  '24',
  '25',
  '26',
  '31',
  '32',
  '33',
  '34',
  '35',
  '41',
  '42',
  '43',
  '44',
  '51',
  '52',
  '53',
  '54',
  '61',
  '62',
  '63',
  '71',
  '72',
  '73',
  '74',
  '75',
  '81',
  '82',
  '83',
  '91',
  '92',
  '93',
  '94',
  '95',
  '96',
];

export interface EuresPartition {
  readonly country: string;
  readonly isco?: string;
}

function searchBody(partition: EuresPartition, page: number) {
  return {
    resultsPerPage: PAGE,
    page: page + 1,
    sortSearch: 'MOST_RECENT',
    keywords: [],
    publicationPeriod: null,
    occupationUris: partition.isco ? [`http://data.europa.eu/esco/isco/C${partition.isco}`] : [],
    skillUris: [],
    requiredExperienceCodes: [],
    positionScheduleCodes: [],
    sectorCodes: [],
    educationAndQualificationLevelCodes: [],
    positionOfferingCodes: [],
    locationCodes: [partition.country],
    euresFlagCodes: [],
    otherBenefitsCodes: [],
    requiredLanguages: [],
    minNumberPost: null,
    sessionId: 'openqareer',
    requestLanguage: 'en',
  };
}

const BA_DETAIL = /^(https?:\/\/(?:www\.)?arbeitsagentur\.de\/jobsuche\/jobdetail\/)([^?#]+)/i;

/** Поиск Bundesagentur вместо вакансии: такая ссылка не прямой отклик. */
const BA_SEARCH =
  /^https?:\/\/(?:www\.)?arbeitsagentur\.de\/jobsuche(?!\/jobdetail\/[^?#])(?:[/?#]|$)/i;

/**
 * Номер вакансии Bundesagentur бывает с косой чертой. Как есть сайт уводит такую ссылку на поиск,
 * с `%2F` отвечает 404; вакансию открывает только двойное кодирование (замер 30.12).
 */
const directApplyUrl = (link: string): string | undefined =>
  BA_SEARCH.test(link)
    ? undefined
    : link.replace(
        BA_DETAIL,
        (_all, base: string, reference: string) =>
          base + reference.replace(/%2F/gi, '/').replaceAll('/', '%252F'),
      );

/**
 * Инструкция отклика — свободный текст. Адрес берётся, только когда он в ней один: из двух
 * («не пишите на …, откликайтесь на …») выбрать по тексту нельзя.
 */
export function euresApplyUrl(instructions: readonly string[]): string | undefined {
  const plain = instructions.join('\n').replace(/&amp;/g, '&');
  const unique = (found: readonly string[]) => [...new Set(found)];
  const links = unique(
    (plain.match(/https?:\/\/[^\s<>"']+/gi) ?? []).map((link) => link.replace(/[.,;)]+$/, '')),
  );
  if (links.length > 0) return links.length === 1 ? directApplyUrl(links[0] as string) : undefined;
  const emails = unique(plain.match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g) ?? []);
  return emails.length === 1 ? mailto(emails[0] as string) : undefined;
}

function detailOf(payload: unknown) {
  const root = record(payload);
  const profiles = record(root.jvProfiles);
  const profile = record(profiles[text(root.preferredLanguage)] ?? Object.values(profiles)[0]);
  const instructions = (asArray(profile.applicationInstructions) ?? []).map(text);
  return {
    company: text(record(profile.employer).name),
    applyUrl: euresApplyUrl(instructions),
    place: placesOf(profile.locations),
    full: sections([
      ['', text(profile.description)],
      ['Employer', text(record(profile.employer).description)],
      ['How to apply', instructions.join('\n')],
    ]),
  };
}

/** Площадка временами отвечает 400 `RESOURCE_UNAVAILABLE` на верный запрос: повтор проходит. */
async function withRetry(client: FeedClient, request: () => Promise<unknown>): Promise<unknown> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await request();
    } catch (error) {
      if (isCancelled(error) || attempt >= SEARCH_ATTEMPTS) throw error;
      await client.pause(RETRY_PAUSE_MS * attempt);
    }
  }
}

export const euresPlan: PlatformPlan<EuresPartition, unknown> = {
  // Выдача меняется на ходу и читается не вся: снимает только карточка с 404, дважды подряд.
  dropsByWalk: false,
  // Потолок делится между странами: иначе весь достаётся первой по списку.
  newestPerRoot: true,
  roots: () => COUNTRIES.map((country) => ({ country })).reverse(),
  maxPerPartition: PAGE * MAX_PAGES,
  split: (partition) =>
    partition.isco
      ? undefined
      : ISCO_SUBMAJOR.map((isco) => ({ country: partition.country, isco })),
  maxPages: MAX_PAGES,
  idOf: (item) => text(record(item).id),
  pageDelayMs: 1_000,
  async readPage(client, partition, page) {
    const payload = record(
      await withRetry(client, () =>
        client.getJson(`${API}/jv-search/search`, {
          method: 'POST',
          body: searchBody(partition, page),
        }),
      ),
    );
    const items = asArray(payload.jvs);
    if (!items) throw new Error('vacancy_source_payload_unreadable: eures jvs');
    return { items, total: Number(payload.numberRecords) || 0, more: items.length === PAGE };
  },
  async build(item, env) {
    const row = record(item);
    const id = text(row.id);
    if (!id) return undefined;
    const publishedAt = fromEpochMilliseconds(row.creationDate);
    const known = env.known(id);
    let full = known?.fullDescription;
    let applyUrl = known?.applyUrl && directApplyUrl(known.applyUrl);
    let company = text(record(row.employer).name) || known?.company || '';
    const codes = hasCountryCodes(known?.location ?? '');
    let location = (!codes && known?.location) || countriesOf(row.locationMap);
    const unread = !full && worthDetail(publishedAt);
    // Взятую с кодом вместо места перечитывают ради города; нет бюджета — хватит страны.
    const recheck = unread ? env.takeDetail() : codes && env.takeDetail();
    if (unread && !recheck) return 'defer';
    if (recheck) {
      await env.client.pause(euresPlan.pageDelayMs);
      try {
        const detail = detailOf(
          await withRetry(env.client, () =>
            env.client.getJson(`${API}/jv/id/${encodeURIComponent(id)}?requestLang=en`),
          ),
        );
        full = detail.full || full;
        applyUrl = detail.applyUrl ?? applyUrl;
        company = company || detail.company;
        location = detail.place || location;
      } catch (error) {
        if (isCancelled(error)) throw error;
        // Карточка не открылась: текст списка; полный дочитает следующий обход.
        env.detailFailed();
      }
    }
    return platformVacancy(env, {
      externalId: id,
      title: text(row.title),
      company,
      url: `${PUBLIC}${id}?lang=en`,
      location,
      summary: sections([['', text(row.description)]]),
      full,
      publishedAt,
      applyUrl,
    });
  },
};
