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

describe('настройка писем', () => {
  it('по умолчанию выключена', () => {
    expect(readCandidateMailConfig({})).toBeUndefined();
    expect(readCandidateMailConfig({ ...full, OPENQAREER_CANDIDATE_MAIL: '' })?.enabled).toBe(false);
  });
  it('полная настройка: два ключа на время смены', () => {
    const config = readCandidateMailConfig(full);
    expect(config).toMatchObject({ enabled: true, urls: [full.OPENQAREER_MAIL_POSTGRES_URLS] });
    expect([...(config?.inboundKeys.keys() ?? [])]).toEqual(['k1', 'k2']);
  });
  it.each([
    ['OPENQAREER_MAIL_POSTGRES_URLS', ''], ['OPENQAREER_MAIL_POSTGRES_URLS', 'mysql://x'],
    ['OPENQAREER_MAIL_INBOUND_KEYS', ''], ['OPENQAREER_MAIL_INBOUND_KEYS', 'k1:short'], ['OPENQAREER_MAIL_FORWARD_FROM', ''],
  ])('неполная настройка %s=%s не запускается', (name, value) => {
    expect(() => readCandidateMailConfig({ ...full, [name]: value })).toThrow(name);
  });
  it('ни одна редакция согласия пока не разрешает аккаунты', () => {
    expect(hasAccountMandate({ hasConsentVersion: () => true }, 'c1')).toBe(false);
  });
});
