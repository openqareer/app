/**
 * B878: строка подбора без повторов. В `vacancy_cluster_input` id записан четыре раза, ссылка —
 * два, ключи полей и даты — текстом: 1 025 байт на вакансию при ≈450 нужных.
 *
 * Строка — JSON-массив по местам. Всё, что не укладывается в него без потерь, остаётся прежним
 * JSON-объектом: `packMatchRow` сверяет обратное чтение, поэтому потерять поле нельзя.
 */
import { isDeepStrictEqual } from 'node:util';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';

/** Первое место массива; новый порядок полей получает новый номер. */
const VERSION = 1;
/** Стоит в ссылке вместо внешнего id. */
const ID_MARK = '\u0001';
const HEX_KEY = /^[0-9a-f]{32}$/u;

type Row = [
  version: number,
  title: string,
  company: string,
  location: string | 0,
  remote: 0 | 1 | 2,
  description: string,
  skills: string[],
  url: string,
  sourceIdLength: number,
  sourceType: string,
  sourceName: string | 0,
  observedAt: number | string,
  publishedAt: number | string,
  textKey?: string | 0,
  remoteScope?: string | 0,
  rest?: Partial<UnifiedVacancy> | 0,
];

const POSITIONAL = new Set([
  ...['id', 'fingerprint', 'title', 'company', 'location', 'isRemote', 'description'],
  ...['requiredSkills', 'url', 'provenance', 'publishedAt', 'textKey', 'remoteScope'],
]);

/** Дата миллисекундами, если из них получается та же запись. */
function packDate(value: string): number | string {
  const ms = Date.parse(value);
  return Number.isFinite(ms) && new Date(ms).toISOString() === value ? ms : value;
}

const readDate = (value: number | string): string =>
  typeof value === 'number' ? new Date(value).toISOString() : value;

function compact(vacancy: UnifiedVacancy): string {
  const { provenance } = vacancy;
  const externalId = provenance.externalId ?? '';
  const rest = Object.fromEntries(
    Object.entries(vacancy).filter(
      ([key, value]) => !POSITIONAL.has(key) && !(key === 'status' && value === 'active'),
    ),
  );
  const row: Row = [
    VERSION,
    vacancy.title,
    vacancy.company,
    vacancy.location ?? 0,
    vacancy.isRemote === undefined ? 2 : vacancy.isRemote ? 1 : 0,
    vacancy.description,
    vacancy.requiredSkills,
    externalId ? vacancy.url.split(externalId).join(ID_MARK) : vacancy.url,
    provenance.sourceId.length,
    provenance.sourceType,
    provenance.sourceName ?? 0,
    packDate(provenance.observedAt),
    packDate(vacancy.publishedAt),
    vacancy.textKey && HEX_KEY.test(vacancy.textKey)
      ? Buffer.from(vacancy.textKey, 'hex').toString('base64url')
      : 0,
    vacancy.remoteScope ?? 0,
    Object.keys(rest).length > 0 ? rest : 0,
  ];
  while (row.at(-1) === 0) row.pop();
  return JSON.stringify(row);
}

function expand(id: string, row: Row): UnifiedVacancy {
  const [, title, company, location, remote, description, requiredSkills] = row;
  const sourceId = id.slice(0, row[8]);
  const externalId = id.slice(row[8] + 1);
  const url = row[7].includes(ID_MARK) ? row[7].split(ID_MARK).join(externalId) : row[7];
  return {
    id,
    fingerprint: id,
    title,
    company,
    ...(location === 0 ? {} : { location }),
    ...(remote === 2 ? {} : { isRemote: remote === 1 }),
    description,
    requiredSkills,
    url,
    provenance: {
      sourceType: row[9] as UnifiedVacancy['provenance']['sourceType'],
      sourceId,
      ...(row[10] === 0 ? {} : { sourceName: row[10] }),
      sourceUrl: url,
      externalId,
      observedAt: readDate(row[11]),
    },
    publishedAt: readDate(row[12]),
    status: 'active',
    ...(row[13] ? { textKey: Buffer.from(row[13], 'base64url').toString('hex') } : {}),
    ...(row[14] ? { remoteScope: row[14] } : {}),
    ...(row[15] ? row[15] : {}),
  };
}

/** Проекция записи `id`; объект или массив, решает первый символ. */
export function readMatchRow(id: string, packed: string): unknown {
  const parsed: unknown = JSON.parse(packed);
  if (!Array.isArray(parsed)) return parsed;
  if (parsed[0] !== VERSION) throw new Error(`match row version ${String(parsed[0])}`);
  return expand(id, parsed as Row);
}

/** Id стоит перед массивом до перевода строки: с такими знаками границу не найти. */
const AMBIGUOUS_ID = /^\{|[\n\0]/u;

export function packMatchRow(id: string, projection: UnifiedVacancy): string {
  const plain = JSON.stringify(projection);
  if (AMBIGUOUS_ID.test(id)) return plain;
  try {
    const packed = compact(projection);
    if (isDeepStrictEqual(readMatchRow(id, packed), JSON.parse(plain))) return packed;
  } catch {
    // Неполная запись: хранится как есть.
  }
  return plain;
}
