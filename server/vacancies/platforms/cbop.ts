import { asArray, fromIso, numeric, record, text } from '../jsonVacancyRecord';
import { mailto, platformVacancy, sections } from './build';
import type { PlatformPlan } from './partitionReader';

/**
 * CBOP — центральная база предложений труда Польши (oferty.praca.gov.pl). Читается только список
 * портала: обязанности, требования и условия есть в его строке. Карточка `szczegoly/<id>`
 * отвечает отказом автосбору (замер 24.12) и не запрашивается.
 */
const SEARCH = 'https://oferty.praca.gov.pl/portal-api/v3/oferta/wyszukiwanie';
const PAGE = 100;
const PUBLIC = 'https://oferty.praca.gov.pl/portal/lista-ofert/szczegoly-oferty/';
/** Работодатель скрыт за центром занятости: по такому «названию» карточки склеились бы. */
const HIDDEN_EMPLOYER = /^kontakt przez/i;

/** `23.12.2026` → ISO. */
export function plDate(value: unknown): string {
  const match = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(text(value));
  return match ? fromIso(`${match[3]}-${match[2]}-${match[1]}`) : fromIso(value);
}

/** `od 5 110 PLN`, `od 30,50 PLN do 35 PLN`. Период площадка называет отдельно, не угадываем. */
export function plSalary(value: unknown) {
  const amounts = [
    ...text(value)
      .replace(/[\s ]/g, '')
      .matchAll(/\d+(?:,\d+)?/g),
  ].map((m) => numeric(m[0].replace(',', '.')));
  const [from, to] = amounts;
  return from === undefined ? undefined : { from, ...(to ? { to } : {}), currency: 'PLN' };
}

export const cbopPlan: PlatformPlan<'all', unknown> = {
  roots: () => ['all'],
  maxPages: 1_000,
  pageDelayMs: 1_000,
  idOf: (item) => text(record(item).id),
  async readPage(client, _partition, page) {
    const answer = record(
      await client.getJson(`${SEARCH}?page=${page}&size=${PAGE}`, { method: 'POST', body: {} }),
    );
    // Отказ приходит как 200 без `payload`: это отказ площадки, а не конец выдачи.
    const payload = record(record(answer.payload).ofertyPracyPage);
    const items = asArray(payload.content);
    if (!items) throw new Error(`vacancy_source_refused: cbop ${text(answer.msg).slice(0, 120)}`);
    return { items, total: Number(payload.totalElements) || 0, more: payload.last !== true };
  },
  async build(item, env) {
    const offer = record(item);
    const id = text(offer.id);
    const company = text(offer.pracodawca);
    const full = sections([
      ['Zakres obowiązków', text(offer.zakresObowiazkow)],
      ['Wymagania', text(offer.wymagania)],
    ]);
    if (!id || !full || HIDDEN_EMPLOYER.test(company)) return undefined;
    const facts = sections([
      ['Rodzaj umowy', text(offer.rodzajUmowy)],
      ['Wymiar etatu', text(offer.wymiarZatrud)],
      ['Wynagrodzenie brutto', text(offer.wynagrodzenie)],
      ['Miejsce pracy', text(offer.miejscePracy)],
      ['Data rozpoczęcia', text(offer.dataRozpoczecia)],
      ['Oferta ważna do', text(offer.dataWaznDo)],
    ]);
    return platformVacancy(env, {
      externalId: id,
      title: text(offer.stanowisko),
      company,
      url: `${PUBLIC}${id}`,
      location: [text(offer.miejscePracy), 'Polska'].filter(Boolean).join(', '),
      summary: full,
      full: [full, facts].filter(Boolean).join('\n\n'),
      publishedAt: plDate(offer.dataDodaniaCbop),
      salary: plSalary(offer.wynagrodzenie),
      employmentType: text(offer.rodzajUmowy) || undefined,
      applyUrl: mailto(text(offer.email)),
    });
  },
};
