import { createHash } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { careerInstructionsForRole, careerPromptRevision } from './careerRolePrompts';

/** sha256 `careerInstructionsForRole('career_consultant')` с правилом карточки правок и спорными числами (B930, 30.12.2026). */
const MAIN_CONSULTANT_PROMPT_SHA256 =
  '841d43006bf4802612b73a9336eab1baab2268e03ee5e8bd584bf903b3d622c1';
const OLD_RULE = 'Верни careerTrack = null и actionProposals = []';
const OLD_FULL =
  '- Верни careerTrack = null и actionProposals = []; итоговый трек оркестратор\n  берёт только из валидированного вклада стратега.';
const NEW_FULL =
  '- Поля careerTrack и actionProposals, если они есть в схеме ответа, верни как\n  null и []; если их в схеме нет, не добавляй. Итоговый трек оркестратор берёт\n  только из валидированного вклада стратега.';
const NEW_RULE = 'если их в схеме нет, не добавляй';

describe('consultant prompt and the short-schema switch (B-H2)', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('is exactly the main text and revision while the switch is off', () => {
    vi.stubEnv('OPENQAREER_COACH_REPLY_SCHEMA', '');
    const text = careerInstructionsForRole('career_consultant');

    expect(text).toContain(OLD_RULE);
    expect(text).not.toContain(NEW_RULE);
    expect(careerPromptRevision('career_consultant')).toBe('career-consultant-v1.13-2026-12-30');
    expect(createHash('sha256').update(text).digest('hex')).toBe(MAIN_CONSULTANT_PROMPT_SHA256);
  });

  it('changes only that rule and the revision when the switch is on', () => {
    const off = careerInstructionsForRole('career_consultant');
    vi.stubEnv('OPENQAREER_COACH_REPLY_SCHEMA', 'on');
    const on = careerInstructionsForRole('career_consultant');

    expect(on).toContain(NEW_RULE);
    expect(on).not.toContain(OLD_RULE);
    expect(on.replace(NEW_FULL, OLD_FULL)).toBe(off);
    expect(careerPromptRevision('career_consultant')).toBe('career-consultant-v1.13-2026-12-30');
  });

  it('leaves the other roles alone', () => {
    const before = careerInstructionsForRole('career_strategist');
    vi.stubEnv('OPENQAREER_COACH_REPLY_SCHEMA', 'on');
    expect(careerInstructionsForRole('career_strategist')).toBe(before);
    expect(careerPromptRevision('career_strategist')).toBe('career-strategist-v1.8-2026-11-22');
  });
});
