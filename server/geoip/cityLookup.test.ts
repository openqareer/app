import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { lookupCity } from './cityLookup';
import { buildMmdb, cityRecord } from './mmdbTestBuilder';

const directory = mkdtempSync(join(tmpdir(), 'openqareer-geoip-'));
afterAll(() => rmSync(directory, { recursive: true, force: true }));

function file(name: string, content: Buffer): string {
  const path = join(directory, name);
  writeFileSync(path, content);
  return path;
}

const ENTRIES = [
  { network: '5.255.255.0', prefix: 24, data: cityRecord({ en: 'Moscow', ru: 'Москва' }) },
  { network: '8.8.8.0', prefix: 24, data: cityRecord({ en: 'Mountain View' }) },
  { network: '2a02:6b8::', prefix: 32, data: cityRecord({ en: 'Moscow', ru: 'Москва' }) },
  { network: '9.9.9.0', prefix: 24, data: { country: { iso_code: 'CH' } } },
  { network: '10.0.0.0', prefix: 8, data: cityRecord({ en: 'Private' }) },
];

describe('B843: city by IP from a local MMDB file', () => {
  it.each([24, 28, 32] as const)('reads IPv4 and IPv6 with %i-bit records', (recordSize) => {
    const path = file(`${recordSize}.mmdb`, buildMmdb(ENTRIES, { recordSize }));
    expect(lookupCity(path, '5.255.255.7')).toBe('Москва');
    expect(lookupCity(path, '::ffff:5.255.255.7')).toBe('Москва');
    expect(lookupCity(path, '2a02:6b8::feed:0ff')).toBe('Москва');
    expect(lookupCity(path, '8.8.8.8')).toBe('Mountain View');
  });

  it('is empty for unknown, private and malformed addresses', () => {
    const path = file('empty.mmdb', buildMmdb(ENTRIES));
    for (const ip of [
      '1.1.1.1',
      '9.9.9.9',
      '10.1.2.3',
      '127.0.0.1',
      '::1',
      'fd00::1',
      'nope',
      '',
    ]) {
      expect(lookupCity(path, ip), ip).toBeNull();
    }
  });

  it('is empty without a file or with a broken one', () => {
    expect(lookupCity(join(directory, 'missing.mmdb'), '8.8.8.8')).toBeNull();
    expect(lookupCity(file('junk.mmdb', Buffer.from('not a database')), '8.8.8.8')).toBeNull();
    const whole = buildMmdb(ENTRIES);
    const cut = whole.subarray(whole.length - 120);
    expect(lookupCity(file('cut.mmdb', cut), '8.8.8.8')).toBeNull();
  });

  it('refuses a metadata integer longer than its type', () => {
    const content = Buffer.from(buildMmdb(ENTRIES));
    const key = content.lastIndexOf('record_size');
    // Управляющий байт uint16 сразу за ключом: длину 1–2 подменяем на 8.
    content[key + 'record_size'.length] = (5 << 5) | 8;
    expect(lookupCity(file('long-int.mmdb', content), '8.8.8.8')).toBeNull();
  });
});
