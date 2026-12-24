import { asArray, fromIso, numeric, record, text } from '../jsonVacancyRecord';
import { platformVacancy, sections, worthDetail } from './build';
import type { PlatformPlan } from './partitionReader';

/**
 * CBOP — центральная база предложений труда Польши (oferty.praca.gov.pl). Открытый JSON портала:
 * список страницами по 100 и карточка `szczegoly/<id>` со всеми разделами.
 */
const API = 'https://oferty.praca.gov.pl/portal-api/v3/oferta';
const PAGE = 100;
const PUBLIC = 'https://oferty.praca.gov.pl/portal/lista-ofert/szczegoly-oferty/';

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

function fullText(detail: Record<string, unknown>): string {
  const terms = record(detail.warunki);
  const employer = record(detail.pracodawca);
  return sections([
    ['Zakres obowiązków', text(terms.zakresObowiazkow)],
    ['Wymagania', requirementText(detail.wymagania)],
    ['Zawód', text(terms.zawod)],
    ['Rodzaj umowy', text(terms.rodzajUmowy)],
    ['Wymiar etatu', text(terms.wymiarEtatu)],
    ['System wynagradzania', text(terms.systemWynagradzania)],
    ['Wynagrodzenie', text(terms.wynagrodzenieBruttoOdCzas)],
    ['Opis wynagrodzenia', text(terms.opisWynagr)],
    ['Premie', text(terms.premie)],
    ['Dodatkowe świadczenia', text(terms.dodatkoweSwiadczenia)],
    ['Zmianowość', text(terms.zmianowosc)],
    [
      'Dni i godziny pracy',
      [text(terms.dniPracy), text(terms.godzinyPracy)].filter(Boolean).join(', '),
    ],
    ['Miejsce pracy', text(terms.miejscePracy)],
    ['Inne informacje', text(terms.inneInformacje)],
    ['O pracodawcy', text(employer.opisDzialanosciGospodarczej)],
    ['Sposób aplikowania', text(employer.sposobAplikowania)],
    ['Wymagane dokumenty', text(employer.wymaganeDokumetny)],
    ['Jak przekazać dokumenty', text(employer.sposobPrzekazaniaDok)],
    ['Dodatkowe informacje o aplikowaniu', text(employer.dodatkoweInfDotAplikowania)],
  ]);
}

const LABELS: Readonly<Record<string, string>> = {
  konieczne: 'Konieczne',
  pozadane: 'Pożądane',
  dodatkowe: 'Dodatkowe',
  wyksztalcenie: 'wykształcenie',
  uprawnienie: 'uprawnienia',
  jezyk: 'język',
  zawod: 'zawód',
  inne: 'Inne',
  stazPracyOgolem: 'Staż pracy ogółem',
};

/** Требования приходят строкой, списком или объектом по группам — берётся весь текст. */
export function requirementText(value: unknown): string {
  if (typeof value === 'string' || typeof value === 'number') return String(value);
  if (Array.isArray(value)) return value.map(requirementText).filter(Boolean).join('\n');
  return Object.entries(record(value))
    .map(([key, child]) => {
      const inner = requirementText(child);
      return inner ? `${LABELS[key] ?? key}:\n${inner}` : '';
    })
    .filter(Boolean)
    .join('\n');
}

/** `P` — прямо работодателю (почта), `U` — через уездный центр занятости. */
function applyUrlOf(email: string, www: string): string | undefined {
  if (email) return `mailto:${email}`;
  return /^https?:\/\//i.test(www) ? www : undefined;
}

export const cbopPlan: PlatformPlan<'all', unknown> = {
  roots: () => ['all'],
  maxPages: 1_000,
  pageDelayMs: 1_000,
  async readPage(client, _partition, page) {
    const payload = record(
      record(
        record(
          await client.getJson(`${API}/wyszukiwanie?page=${page}&size=${PAGE}`, {
            method: 'POST',
            body: {},
          }),
        ).payload,
      ).ofertyPracyPage,
    );
    const items = asArray(payload.content);
    if (!items) throw new Error('vacancy_source_payload_unreadable: cbop content');
    return { items, total: Number(payload.totalElements) || 0, more: payload.last !== true };
  },
  async build(item, env) {
    const offer = record(item);
    const id = text(offer.id);
    if (!id) return undefined;
    const publishedAt = plDate(offer.dataDodaniaCbop);
    let full = env.known(id)?.fullDescription;
    let applyUrl = applyUrlOf(text(offer.email).trim(), '');
    if (!full && worthDetail(publishedAt)) {
      if (!env.takeDetail()) return 'defer';
      await env.client.pause(cbopPlan.pageDelayMs);
      try {
        const detail = record(
          record(await env.client.getJson(`${API}/szczegoly/${encodeURIComponent(id)}`)).payload,
        );
        full = fullText(detail) || undefined;
        const employer = record(detail.pracodawca);
        applyUrl = applyUrlOf(text(employer.email).trim(), text(employer.www).trim()) ?? applyUrl;
      } catch {
        // Карточка не открылась: вакансия идёт с текстом списка, полный дочитает следующий обход.
      }
    }
    return platformVacancy(env, {
      externalId: id,
      title: text(offer.stanowisko),
      company: text(offer.pracodawca),
      url: `${PUBLIC}${id}`,
      location: [text(offer.miejscePracy), 'Polska'].filter(Boolean).join(', '),
      summary: sections([
        ['Zakres obowiązków', text(offer.zakresObowiazkow)],
        ['Wymagania', text(offer.wymagania)],
      ]),
      full,
      publishedAt,
      salary: plSalary(offer.wynagrodzenie),
      employmentType: text(offer.rodzajUmowy) || undefined,
      applyUrl,
    });
  },
};
