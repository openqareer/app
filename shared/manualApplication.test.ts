import { describe, expect, it } from 'vitest';
import { isManualApplication } from './manualApplication';

const manual = {
  clusterId: null,
  vacancy: { title: 'Product Manager', company: 'Snowflake', url: '', source: 'other' },
  deliveryReceipt: null,
};

describe('isManualApplication (B943)', () => {
  it('запись, внесённая руками, удаляется', () => {
    expect(isManualApplication(manual)).toBe(true);
    expect(isManualApplication({ ...manual, vacancy: { ...manual.vacancy, source: 'recruiter' } })).toBe(true);
  });

  it('карточка из подбора не удаляется', () => {
    expect(isManualApplication({ ...manual, clusterId: 'cluster-1' })).toBe(false);
    expect(isManualApplication({ ...manual, vacancy: { ...manual.vacancy, source: 'src-remotive' } })).toBe(false);
    expect(isManualApplication({ ...manual, vacancy: null })).toBe(false);
  });

  it('отклик на hh.ru не удаляется', () => {
    const vacancy = { ...manual.vacancy, url: 'https://hh.ru/vacancy/123456' };
    expect(isManualApplication({ ...manual, vacancy })).toBe(false);
  });

  it('отклик с квитанцией отправки не удаляется', () => {
    const deliveryReceipt = { kind: 'platform_confirmation' as const, value: 'ok' };
    expect(isManualApplication({ ...manual, deliveryReceipt })).toBe(false);
  });
});
