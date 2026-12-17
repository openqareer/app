import { clusterLocations, type ClusterLocated } from './clusterLocations';
import { HOME_COUNTRY } from './locationGazetteer';
import { parseVacancyLocation } from './locationTree';
import { parseRemoteScope, remoteScopeAllows } from './remoteScope';

/** Плитки «Где работать» листа фильтров (g15). */
export type WhereId = 'ru' | 'remote' | 'abroad';
export const WHERE_IDS: readonly WhereId[] = ['ru', 'remote', 'abroad'];
/** «Удалённо, откуда работаете». */
export type RemoteFrom = 'ru' | 'any';
export const REMOTE_FROM_IDS: readonly RemoteFrom[] = ['ru', 'any'];

/** Что условия «Где работать» читают из вакансии; клиент и сервер передают свои строки. */
export interface WhereSubject {
  readonly cluster: {
    readonly isRemote?: boolean;
    readonly canonicalLocation?: string;
    readonly places?: ClusterLocated['places'];
    readonly remoteScope?: string;
  };
}

/** Страна строки места; место без страны (`undefined`) ни в одну из плиток стран не входит. */
export function placeSide(location: string | undefined): 'ru' | 'abroad' | undefined {
  const place = location?.trim();
  if (!place) return undefined;
  const country = parseVacancyLocation({ location: place })?.country;
  if (!country) return undefined;
  return country === HOME_COUNTRY ? 'ru' : 'abroad';
}

export function matchesWhere(item: WhereSubject, where: readonly WhereId[]): boolean {
  if (where.length === 0) return true;
  if (item.cluster.isRemote && where.includes('remote')) return true;
  // Удалённая с названным городом входит и в страну: так же считают числа на плитках.
  return clusterLocations(item.cluster).some((location) => {
    const side = placeSide(location);
    return side !== undefined && where.includes(side);
  });
}

/** Из какой страны можно работать удалённо; офисных вакансий это условие не касается. */
export function matchesRemoteFrom(item: WhereSubject, from: RemoteFrom | undefined): boolean {
  if (!from || !item.cluster.isRemote) return true;
  const scope = parseRemoteScope(item.cluster.remoteScope);
  if (from === 'any') return scope?.kind === 'global';
  return scope === undefined || remoteScopeAllows(scope, ['ru']);
}
