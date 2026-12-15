import { describe, expect, it } from 'vitest';
import { IpCountryFormatError, buildIpCountryTable, parseIpAddress } from './ipCountryTable';

const CSV = [
  '1.0.0.0,1.0.0.255,AU',
  '5.255.255.0,5.255.255.255,RU',
  '5.255.256.0,5.255.256.9,XX',
  '10.0.0.0,10.0.0.255,ZZ',
  '81.2.69.0,81.2.69.255,GB',
  '2001:db8::,2001:db8:ffff:ffff:ffff:ffff:ffff:ffff,DE',
  '2a02:6b8::,2a02:6b8:ffff:ffff:ffff:ffff:ffff:ffff,RU',
].join('\n');

const table = buildIpCountryTable(CSV, { minRecords: 1, minRuRanges: 1, maxBadShare: 0.5 });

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
  it('принимает заголовок и кавычки (RFC 4180)', () => {
    const t = buildIpCountryTable('"start","end","country"\r\n"5.255.255.0","5.255.255.255","RU"\r\n', { minRecords: 1, minRuRanges: 1 });
    expect(t.lookup('5.255.255.7')).toBe('RU');
  });

  it('битый файл отвергается: мало строк, мусор, нет диапазонов РФ', () => {
    expect(() => buildIpCountryTable('<html>not found</html>', { minRecords: 1, minRuRanges: 1 })).toThrow(IpCountryFormatError);
    expect(() => buildIpCountryTable(CSV, { minRecords: 100, minRuRanges: 1, maxBadShare: 0.5 })).toThrow(/records/u);
    expect(() => buildIpCountryTable('1.0.0.0,1.0.0.255,AU\n', { minRecords: 1, minRuRanges: 1 })).toThrow(/RU/u);
    expect(() => buildIpCountryTable('', { minRecords: 1, minRuRanges: 1 })).toThrow(IpCountryFormatError);
  });

  it('много битых строк — отказ', () => {
    const lines = ['5.255.255.0,5.255.255.255,RU', ...Array.from({ length: 50 }, (_, i) => `broken-${i}`)];
    expect(() => buildIpCountryTable(lines.join('\n'), { minRecords: 1, minRuRanges: 1 })).toThrow(IpCountryFormatError);
  });

  it('перекрывающиеся и неупорядоченные строки не ломают поиск', () => {
    const t = buildIpCountryTable('9.9.9.0,9.9.9.255,US\n5.255.255.0,5.255.255.255,RU\n', { minRecords: 1, minRuRanges: 1 });
    expect(t.lookup('9.9.9.9')).toBe('US');
    expect(t.lookup('5.255.255.1')).toBe('RU');
  });
});
