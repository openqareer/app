import { describe, expect, it } from 'vitest';
import type { HhResumeSnapshot } from '../../shared/hhCandidateSession';
import type { HhAttemptRow } from '../candidate/sqliteHhSessionRepository';
import { autoAttemptId } from './autoApply';
import { hhApplyGate } from './hhApplyGate';

const NOW = new Date('2026-10-12T12:00:00.000Z');
const SNAPSHOT = { resumes: [{ id: 'abc123', title: 'CTO' }] } as unknown as HhResumeSnapshot;

const attempt = (id: string, extra: Partial<HhAttemptRow> = {}): HhAttemptRow =>
  ({
    id, vacancyId: id, resumeId: 'abc123', startedAt: '2026-10-12T07:00:00.000Z', finishedAt: '2026-10-12T07:01:00.000Z',
    outcome: 'sent', failureCode: null, ...extra,
  }) as HhAttemptRow;
const manual = (count: number) => Array.from({ length: count }, (_, index) => attempt(`m${index}`));
const automatic = (count: number) => Array.from({ length: count }, (_, index) => attempt(autoAttemptId(`a${index}`)));
const gate = (recent: readonly HhAttemptRow[], auto = false, forVacancy: readonly HhAttemptRow[] = []) =>
  hhApplyGate({ snapshot: SNAPSHOT, resumeId: 'abc123', recent, forVacancy, now: NOW, ...(auto ? { automatic: true } : {}) });

describe('дневной предел hh.ru', () => {
  it('по нажатию — 15 за сутки, автоотклики их не съедают', () => {
    expect(gate(manual(14))).toEqual({ ok: true, remainingToday: 0 });
    expect(gate(manual(15))).toEqual({ ok: false, refusal: 'hh_daily_limit_reached' });
    expect(gate([...automatic(20), ...manual(3)])).toEqual({ ok: true, remainingToday: 11 });
  });

  it('вместе с автооткликами — не больше 50 за сутки', () => {
    expect(gate([...automatic(49)], true)).toEqual({ ok: true, remainingToday: 0 });
    expect(gate([...automatic(35), ...manual(15)], true)).toEqual({ ok: false, refusal: 'hh_daily_limit_reached' });
    expect(gate([...automatic(48), ...manual(2)])).toEqual({ ok: false, refusal: 'hh_daily_limit_reached' });
  });

  it('проверка VPN не занимает ни предел по нажатию, ни общий потолок', () => {
    const checked = (id: string) => attempt(id, { outcome: 'failed', failureCode: 'hh_vpn_check' });
    expect(gate([...manual(14), checked('v1')])).toEqual({ ok: true, remainingToday: 0 });
    expect(gate([...automatic(49), checked(autoAttemptId('v2'))], true)).toEqual({ ok: true, remainingToday: 0 });
  });

  it('после проверки hh.ru час не отправляет никто', () => {
    const captcha = attempt('x', { outcome: 'failed', failureCode: 'captcha', finishedAt: '2026-10-12T11:30:00.000Z' });
    expect(gate([captcha])).toEqual({ ok: false, refusal: 'hh_cooldown' });
    expect(gate([captcha], true)).toEqual({ ok: false, refusal: 'hh_cooldown' });
  });

  it('на вакансию, куда отклик уже ушёл, второй не идёт', () => {
    expect(gate([], true, [attempt('101')])).toEqual({ ok: false, refusal: 'hh_already_applied' });
    const open = attempt('101', { outcome: null, finishedAt: null, startedAt: '2026-10-12T11:59:00.000Z' });
    expect(gate([], true, [open])).toEqual({ ok: false, refusal: 'hh_apply_in_progress' });
  });

  it('рукой не начать, пока автоотклик ещё может уйти: он ждёт исхода 15 минут, ручной — 5', () => {
    const open = (id: string, startedAt: string) =>
      attempt(id, { outcome: null, finishedAt: null, startedAt });
    expect(gate([], false, [open(autoAttemptId('a'), '2026-10-12T11:46:00.000Z')])).toEqual({
      ok: false,
      refusal: 'hh_apply_in_progress',
    });
    expect(gate([], false, [open(autoAttemptId('a'), '2026-10-12T11:44:00.000Z')]).ok).toBe(true);
    expect(gate([], false, [open('m', '2026-10-12T11:54:00.000Z')]).ok).toBe(true);
  });
});
