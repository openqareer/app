import { describe, expect, it } from 'vitest';
import { IpCountryFormatError, buildIpCountryTable, parseIpAddress, type IpCountryTableOptions } from './ipCountryTable';

const CSV = [
  '1.0.0.0,1.0.0.255,AU',
  '5.255.255.0,5.255.255.255,RU',
  '5.255.256.0,5.255.256.9,XX',
  '10.0.0.0,10.0.0.255,ZZ',
  '81.2.69.0,81.2.69.255,GB',
  '2001:db8::,2001:db8:ffff:ffff:ffff:ffff:ffff:ffff,DE',
  '2a02:6b8::,2a02:6b8:ffff:ffff:ffff:ffff:ffff:ffff,RU',
].join('\n');

const table = await buildIpCountryTable(CSV, { minRecords: 1, minRuRanges: 1, maxBadShare: 0.5 });

describe('lookup IPv4', () => {
  it('границы диапазона: первый и последний адрес внутри, соседние снаружи', () => {
    expect(table.lookup('5.255.255.0')).toBe('RU');
    expect(table.lookup('5.255.255.255')).toBe('RU');
    expect(table.lookup('5.255.254.255')).toBeNull();
    expect(table.lookup('5.255.256.0')).toBeNull(); // битая строка пропущена
    expect(table.lookup('1.0.0.255')).toBe('AU');
    expect(table.lookup('1.0.1.0')).toBeNull();
  });

  it('частные, локальные и зарезервированные адреса — неизвестно, даже если они есть в файле', () => {
    for (const ip of ['10.0.0.5', '192.168.1.1', '172.16.0.1', '127.0.0.1', '169.254.1.1', '100.64.0.1', '0.0.0.0']) {
      expect(table.lookup(ip)).toBeNull();
    }
  });

  it('мусор вместо адреса — неизвестно, без исключения', () => {
    for (const ip of ['', 'abc', '1.2.3', '1.2.3.4.5', '999.1.1.1', '1.2.3.-4', ' ']) {
      expect(table.lookup(ip)).toBeNull();
    }
  });
});

describe('lookup IPv6', () => {
  it('находит страну по сокращённой записи и по границам', () => {
    expect(table.lookup('2001:db8::1')).toBe('DE');
    expect(table.lookup('2001:0db8:0000:0000:0000:0000:0000:0001')).toBe('DE');
    expect(table.lookup('2a02:6b8:ffff:ffff:ffff:ffff:ffff:ffff')).toBe('RU');
    expect(table.lookup('2a02:6b7:ffff::1')).toBeNull();
    expect(table.lookup('2a02:6b9::')).toBeNull();
  });

  it('IPv4 внутри IPv6 читается как IPv4; локальные IPv6 — неизвестно', () => {
    expect(table.lookup('::ffff:81.2.69.10')).toBe('GB');
    for (const ip of ['::1', 'fe80::1', 'fd00::1', 'fc00::5', '::']) expect(table.lookup(ip)).toBeNull();
  });

  it('разбор адреса отвергает двойное «::» и лишние группы', () => {
    expect(parseIpAddress('1::2::3')).toBeNull();
    expect(parseIpAddress('1:2:3:4:5:6:7:8:9')).toBeNull();
    expect(parseIpAddress('12345::')).toBeNull();
  });
});

describe('buildIpCountryTable', () => {
  const small: IpCountryTableOptions = { minRecords: 1, minRuRanges: 1 };
  const reasonOf = async (csv: string, options: IpCountryTableOptions = small) => {
    try {
      await buildIpCountryTable(csv, options);
    } catch (error) {
      return error instanceof IpCountryFormatError ? { reason: error.reason, stats: error.stats } : error;
    }
    return null;
  };

  it('принимает заголовок и кавычки (RFC 4180)', async () => {
    const t = await buildIpCountryTable('"start","end","country"\r\n"5.255.255.0","5.255.255.255","RU"\r\n', small);
    expect(t.lookup('5.255.255.7')).toBe('RU');
  });

  it('битый файл отвергается с причиной и счётчиками, без содержимого', async () => {
    expect(await reasonOf('<html>not found</html>')).toMatchObject({ reason: 'not-range-list', stats: { rows: 1, records: 0 } });
    expect(await reasonOf(CSV, { minRecords: 100, minRuRanges: 1, maxBadShare: 0.5 })).toMatchObject({
      reason: 'too-few-records',
      stats: { records: 6, ruRanges: 2, badLines: 1 },
    });
    expect(await reasonOf('1.0.0.0,1.0.0.255,AU\n')).toMatchObject({ reason: 'too-few-ru-ranges', stats: { records: 1, ruRanges: 0 } });
    expect(await reasonOf('')).toMatchObject({ reason: 'not-range-list' });
  });

  it('много битых строк — отказ', async () => {
    const lines = ['5.255.255.0,5.255.255.255,RU', ...Array.from({ length: 50 }, (_, i) => `broken-${i}`)];
    expect(await reasonOf(lines.join('\n'))).toMatchObject({ reason: 'not-range-list', stats: { badLines: 50 } });
  });

  it('диапазоны не по порядку или пересекаются — битый файл, сортировки нет', async () => {
    expect(await reasonOf('9.9.9.0,9.9.9.255,US\n5.255.255.0,5.255.255.255,RU\n')).toMatchObject({ reason: 'out-of-order' });
    expect(await reasonOf('5.255.255.0,5.255.255.255,RU\n5.255.255.200,5.255.255.250,DE\n')).toMatchObject({ reason: 'out-of-order' });
    expect(await reasonOf('2a02::,2a02::ffff,RU\n2001:db8::,2001:db8::ff,DE\n')).toMatchObject({ reason: 'out-of-order' });
  });

  it('порядок IPv4 и IPv6 проверяется отдельно, соседние диапазоны допустимы', async () => {
    const t = await buildIpCountryTable('1.0.0.0,1.0.0.255,AU\n1.0.1.0,1.0.1.255,RU\n2001:db8::,2001:db8::ff,DE\n', small);
    expect(t.lookup('1.0.1.1')).toBe('RU');
    expect(t.lookup('2001:db8::5')).toBe('DE');
  });

  it('большой файл не задерживает цикл событий дольше порции и уступает ему', async () => {
    const lines: string[] = [];
    for (let i = 0; i < 20_000; i += 1) lines.push(`${(i >> 8) + 1}.${i & 255}.0.0,${(i >> 8) + 1}.${i & 255}.0.255,${i % 3 ? 'RU' : 'DE'}`);
    let yields = 0;
    const t = await buildIpCountryTable(lines.join('\n'), small, async () => {
      yields += 1;
      await new Promise((resolve) => setImmediate(resolve));
    });
    expect(yields).toBeGreaterThan(5);
    expect(t.lookup('1.1.0.9')).toBe('RU');
  });
});

describe('IPv6: диапазоны с границей внутри /64 (настоящие строки dbip-country-lite-2026-12)', () => {
  const REAL = [
    '2001:511::,2001:550:0:1000::9a18:1073,US',
    '2001:550:0:1000::9a18:1074,2001:550:0:1000::9a36:a553,AU',
    '2001:550:0:1000::9a36:a554,2001:550:3::f,US',
    '2a02:6b8::,2a02:6b8:ffff:ffff:ffff:ffff:ffff:ffff,RU',
  ].join('\n');
  const options: IpCountryTableOptions = { minRecords: 1, minRuRanges: 1 };

  it('файл упорядочен по 128 битам и принимается', async () => {
    await expect(buildIpCountryTable(REAL, options)).resolves.toMatchObject({ records: 4 });
  });

  it('адреса по обе стороны границы внутри одного /64 дают верные страны', async () => {
    const table = await buildIpCountryTable(REAL, options);
    expect(table.lookup('2001:550:0:1000::1')).toBe('US');
    expect(table.lookup('2001:550:0:1000::9a18:1073')).toBe('US');
    expect(table.lookup('2001:550:0:1000::9a18:1074')).toBe('AU');
    expect(table.lookup('2001:550:0:1000::9a18:1075')).toBe('AU');
    expect(table.lookup('2001:550:0:1000::9a36:a553')).toBe('AU');
    expect(table.lookup('2001:550:0:1000::9a36:a554')).toBe('US');
    expect(table.lookup('2001:550:0:1000::ffff')).toBe('US');
    expect(table.lookup('2001:550:2::1')).toBe('US');
    expect(table.lookup('2001:550:3::10')).toBeNull();
  });

  it('перепутанный по 128 битам файл отвергается', async () => {
    const swapped = [
      '2001:550:0:1000::9a18:1074,2001:550:0:1000::9a36:a553,AU',
      '2001:511::,2001:550:0:1000::9a18:1073,US',
    ].join('\n');
    await expect(buildIpCountryTable(swapped, options)).rejects.toMatchObject({ reason: 'out-of-order' });
    const overlap = '2001:550::,2001:550::ff,US\n2001:550::80,2001:550::1ff,AU';
    await expect(buildIpCountryTable(overlap, options)).rejects.toMatchObject({ reason: 'out-of-order' });
  });

  it('границы одной записи: начало больше конца — битая строка, не порядок', async () => {
    await expect(
      buildIpCountryTable('2001:550::ff,2001:550::1,US\n2a02:6b8::,2a02:6b8::ff,RU', { ...options, maxBadShare: 0.1 }),
    ).rejects.toMatchObject({ reason: 'not-range-list' });
  });
});
