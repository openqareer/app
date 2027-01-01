import { describe, expect, it } from 'vitest';
import { hasAccountMandate } from './accountMandate';
import { readCandidateMailConfig } from './mailConfig';

const key = Buffer.alloc(32, 1).toString('base64');
const full = {
  OPENQAREER_CANDIDATE_MAIL: 'on',
  OPENQAREER_MAIL_POSTGRES_URLS: 'postgres://mail.test/mail',
  OPENQAREER_MAIL_INBOUND_KEYS: `k1:${key},k2:${key}`,
  OPENQAREER_MAIL_FORWARD_FROM: 'letters@mail.openqareer.com',
};

const read = (environment: NodeJS.ProcessEnv) => readCandidateMailConfig(environment, '/var/lib/openqareer/openqareer.db');
const onFile = { ...full, OPENQAREER_MAIL_POSTGRES_URLS: '' };

describe('настройка писем', () => {
  it('по умолчанию выключена', () => {
    expect(read({})).toBeUndefined();
    expect(read({ ...full, OPENQAREER_CANDIDATE_MAIL: '' })?.enabled).toBe(false);
  });
  it('полная настройка: два ключа на время смены', () => {
    const config = read(full);
    expect(config).toMatchObject({ enabled: true, storage: { kind: 'postgres', urls: [full.OPENQAREER_MAIL_POSTGRES_URLS] } });
    expect([...(config?.inboundKeys.keys() ?? [])]).toEqual(['k1', 'k2']);
  });
  it.each([
    ['OPENQAREER_MAIL_POSTGRES_URLS', ''], ['OPENQAREER_MAIL_POSTGRES_URLS', 'mysql://x'],
    ['OPENQAREER_MAIL_INBOUND_KEYS', ''], ['OPENQAREER_MAIL_INBOUND_KEYS', 'k1:short'], ['OPENQAREER_MAIL_FORWARD_FROM', ''],
  ])('неполная настройка %s=%s не запускается', (name, value) => {
    expect(() => read({ ...full, [name]: value })).toThrow(name);
  });
  it('место одно: отдельный файл или PostgreSQL, но не оба и не общая база', () => {
    const path = '/var/lib/openqareer/candidate-mail.db';
    expect(read({ ...onFile, OPENQAREER_MAIL_DATABASE_PATH: path })?.storage).toEqual({ kind: 'sqlite', path });
    expect(() => read({ ...full, OPENQAREER_MAIL_DATABASE_PATH: path })).toThrow('в одном месте');
    for (const wrong of ['mail.db', '/var/lib/openqareer/candidate-mail', '/var/lib/openqareer/../openqareer/openqareer.db']) {
      expect(() => read({ ...onFile, OPENQAREER_MAIL_DATABASE_PATH: wrong })).toThrow('отдельному файлу');
    }
  });
  it('пробное письмо по умолчанию выключено, чужой адрес не подходит', () => {
    expect(read(full)?.probeAddress).toBeNull();
    expect(read({ ...full, OPENQAREER_MAIL_PROBE_ADDRESS: ' Probe.abcdefgh@openqareer.com ' })?.probeAddress).toBe('probe.abcdefgh@openqareer.com');
    for (const wrong of ['support@openqareer.com', 'probe.abcdefgh@example.com']) {
      expect(() => read({ ...full, OPENQAREER_MAIL_PROBE_ADDRESS: wrong })).toThrow('OPENQAREER_MAIL_PROBE_ADDRESS');
    }
  });
  it('ни одна редакция согласия пока не разрешает аккаунты', () => {
    expect(hasAccountMandate({ hasConsentVersion: () => true }, 'c1')).toBe(false);
  });
});
