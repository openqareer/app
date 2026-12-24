import { PRIVATE_EMPLOYER, publicEmployerName } from '../../../shared/privateEmployer';
import { looksLikeSlug } from '../curation/nameCleanup';
import { isGenericCompanyName, nameKey } from '../freehire/freehireImport';
import { addressNamesAnother, sharesBrand } from './brandNames';

/**
 * B910: may a board that is already read be tied to a directory company. The second card took its
 * name from vacancies, and the engine writes the directory name into vacancies of many platforms, so
 * equal names alone prove little: a board several companies point at is a shared one, and a name that
 * names nobody proves nothing. Two samples of 200 pairs checked against the boards on 24.12.
 */
export type BoardLinkKind = 'same_company' | 'network';
export type BoardLinkRefusal =
  | 'name_unusable'
  | 'test_board'
  | 'board_anonymous'
  | 'name_differs'
  | 'address_differs'
  | 'network_unproven'
  | 'country_differs'
  | 'rejected'
  | 'switched_off';

export interface BoardLinkFacts {
  readonly companyKey: string;
  readonly companyName: string;
  /** Name of the card the board is read under; null when it has none. */
  readonly holderName: string | null;
  readonly provider: string;
  readonly slug: string;
  /** Other companies whose collected cards point at the same board. */
  readonly otherCompanies: number;
  /** At least half of the companies on the board bear one brand, and this company is one of them. */
  readonly oneBrand?: boolean;
  /** The company names this board itself on its collected card; no placement was ever checked. */
  readonly fromCard?: boolean;
}

export type BoardLinkVerdict =
  | { readonly kind: BoardLinkKind; readonly refusal?: undefined }
  | { readonly refusal: BoardLinkRefusal; readonly kind?: undefined };

const TEST_BOARD =
  /sandbox|(?:^|[^a-z])(?:demo|test|testing|tests|staging)(?![a-z])|(?:^|[^a-z])[a-z]+(?:demo|test)[-_]?\d*$/i;
/** Ordinary words that end like a test board. */
const NOT_A_TEST = /(?:con|pro|at|de|la|grea|bes|fas)test\d*$/i;
const ANONYMOUS_BOARD = /confiden[ct]ial/i;
const ANONYMOUS_NAME = /^(?:empresa|company|компания)\s+(?:no|do|in|в)\s|confiden[ct]ial/i;
const BOARD_NUMBER = /^[0-9a-f-]{12,}(?::[\w-]+)?$/i;
/** Shorter names turn up inside unrelated board addresses. */
const SLUG_NAME_MIN = 4;

const compact = (value: string): string =>
  value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '');

function namesNobody(name: string): boolean {
  const trimmed = name.trim();
  if ((trimmed.match(/\p{L}/gu) ?? []).length < 2 || BOARD_NUMBER.test(trimmed)) return true;
  if (ANONYMOUS_NAME.test(trimmed) || publicEmployerName(trimmed) === PRIVATE_EMPLOYER) return true;
  // `nameKey` drops scripts other than Latin and Cyrillic, so an empty key says nothing here.
  return nameKey(trimmed) !== '' && isGenericCompanyName(trimmed);
}

export function isTestBoard(slug: string): boolean {
  return TEST_BOARD.test(slug) && !NOT_A_TEST.test(slug);
}

/** Boards of these platforms do belong to companies with Cyrillic names. */
const CYRILLIC_PLATFORMS = new Set(['huntflow', 'peopleforce']);

/** «АРЕС» and a Texan «Ares» share a key only because the key is Latin: 25 of 29 such links were wrong. */
const isTransliterated = (provider: string, companyName: string): boolean =>
  /\p{Script=Cyrillic}/u.test(companyName) && !CYRILLIC_PLATFORMS.has(provider);

export function judgeBoardLink(facts: BoardLinkFacts): BoardLinkVerdict {
  const { companyKey, companyName, holderName, provider, slug, otherCompanies } = facts;
  if (namesNobody(companyName)) return { refusal: 'name_unusable' };
  if (isTestBoard(slug)) return { refusal: 'test_board' };
  if (ANONYMOUS_BOARD.test(slug)) return { refusal: 'board_anonymous' };
  const name = compact(companyName);
  // A point of a network bears its own name, the board bears the network's. A staffing agency looks the
  // same from its clients' cards, so the brand must show in the board's name or in the other companies.
  if (facts.fromCard && otherCompanies > 0 && (holderName === null || name !== compact(holderName)))
    return facts.oneBrand || (holderName && sharesBrand(companyName, holderName, slug))
      ? { kind: 'network' }
      : { refusal: 'network_unproven' };
  if (holderName === null || name !== compact(holderName)) return { refusal: 'name_differs' };
  if (name.length >= SLUG_NAME_MIN && compact(slug).includes(name)) return { kind: 'same_company' };
  if (otherCompanies > 0) return { kind: 'network' };
  // A name copied from an address («anytimefitness-ocilla») is no witness for another address.
  if (looksLikeSlug(companyName, companyKey) || isTransliterated(provider, companyName))
    return { refusal: 'name_differs' };
  return addressNamesAnother(provider, slug, companyName)
    ? { refusal: 'address_differs' }
    : { kind: 'same_company' };
}
