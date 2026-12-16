import { describe, expect, it } from 'vitest';
import { redactRequestUrlForLogs } from './redactRequestUrl';

describe('B875: подпись и почта из уведомления Робокассы не попадают в журнал', () => {
  it('скрывает SignatureValue и EMail, оставляя номер счёта и сумму', () => {
    const logged = redactRequestUrlForLogs(
      '/api/v1/billing/robokassa/result?OutSum=990.000000&InvId=7&SignatureValue=ABCDEF&EMail=a%40b.ru',
    );
    expect(logged).toContain('InvId=7');
    expect(logged).not.toContain('ABCDEF');
    expect(logged).not.toContain('b.ru');
  });
});
