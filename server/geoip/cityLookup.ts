import { BlockList, isIP } from 'node:net';
import { dirname, join } from 'node:path';
import { readMmdbRecord } from './mmdbReader';

const MAX_CITY_LENGTH = 80;

const PRIVATE = new BlockList();
for (const [network, prefix] of [
  ['0.0.0.0', 8],
  ['10.0.0.0', 8],
  ['100.64.0.0', 10],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['172.16.0.0', 12],
  ['192.168.0.0', 16],
] as const) {
  PRIVATE.addSubnet(network, prefix, 'ipv4');
}
PRIVATE.addAddress('::', 'ipv6');
PRIVATE.addAddress('::1', 'ipv6');
PRIVATE.addSubnet('fc00::', 7, 'ipv6');
PRIVATE.addSubnet('fe80::', 10, 'ipv6');

/** База лежит рядом с данными приложения, вне релиза. */
export function geoipDatabasePathOf(config: {
  readonly databasePath: string;
  readonly geoipDatabasePath?: string;
}): string {
  return (
    config.geoipDatabasePath ?? join(dirname(config.databasePath), 'geoip', 'dbip-city-lite.mmdb')
  );
}

function ipv4Bytes(address: string): number[] {
  return address.split('.').map(Number);
}

function ipv6Bytes(address: string): number[] {
  // URL приводит запись к одному виду, в том числе хвост вида ::ffff:1.2.3.4.
  const canonical = new URL(`http://[${address}]`).hostname.slice(1, -1);
  const [head = '', tail] = canonical.split('::');
  const groups = (part: string) => (part ? part.split(':').map((g) => parseInt(g, 16)) : []);
  const left = groups(head);
  const right = tail === undefined ? [] : groups(tail);
  const all = [...left, ...Array<number>(8 - left.length - right.length).fill(0), ...right];
  return all.flatMap((group) => [group >> 8, group & 0xff]);
}

/** Публичный адрес байтами; частный, служебный и не адрес — `null`. */
function publicAddress(ip: string): Uint8Array | null {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/iu.exec(ip)?.[1];
  const address = mapped ?? ip;
  const family = isIP(address);
  if (!family || address.includes('%')) return null;
  if (PRIVATE.check(address, family === 4 ? 'ipv4' : 'ipv6')) return null;
  return Uint8Array.from(family === 4 ? ipv4Bytes(address) : ipv6Bytes(address));
}

/** Город по IP из локальной базы DB-IP; любая неудача — пустой город, вход не ломается. */
export function lookupCity(databasePath: string, ip: string): string | null {
  const address = publicAddress(ip);
  if (!address) return null;
  try {
    const record = readMmdbRecord(databasePath, address) as {
      city?: { names?: { ru?: unknown; en?: unknown } };
    } | null;
    const name = record?.city?.names?.ru ?? record?.city?.names?.en;
    return typeof name === 'string' ? name.trim().slice(0, MAX_CITY_LENGTH) || null : null;
  } catch {
    return null;
  }
}
