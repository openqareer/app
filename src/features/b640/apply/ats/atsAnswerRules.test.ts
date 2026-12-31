import { describe, expect, it } from 'vitest';
import { savedAnswer, savedAnswerKeys } from './atsAnswerRules';

const ALL = { policy: true, terms: true };

describe('B1012: ответы, которые кандидат дал один раз', () => {
  it.each([
    ['Are you willing to undergo a background check? *', ['background']],
    ['I authorize the company to contact my previous employers', ['background']],
    ["I agree to comply with the company's policies", ['companyRules']],
    ['I agree to resolve any disputes through binding arbitration', ['arbitration']],
    ['Are you at least 18 years of age?', ['adult']],
    ['Are you 18 years or older?', ['adult']],
    ['Do we have permission to text you about your application?', ['sms']],
    ['I agree to receive text messages about my application', ['sms']],
  ])('%s → %j', (label, keys) => expect(savedAnswerKeys(label, ALL)).toEqual(keys));

  it.each([
    'I consent to a background check and to receive offers',
    'I consent to a background check. I agree to relocate.',
    'I consent to a background check. I agree to binding arbitration.',
    'I consent to a background check. I agree to the privacy policy.',
    'Are you currently bound by a non-disclosure or non-compete agreement?',
    'Are you subject to any NDA with your current or former employer?',
    'I waive my right to participate in a class action',
    'Are you bound by a non-disclosure agreement?',
    'Are you currently subject to an NDA or non-compete?',
    'Have you signed an NDA with your current employer?',
    'I consent to a background check and drug test',
    'I agree to the arbitration agreement and class action waiver',
    'I agree to comply with the company policies and to receive marketing emails',
    'Have you ever failed a background check?',
    'I agree to assign my inventions to the company',
    'May we contact your current employer?',
    'I agree to receive text messages',
    'Do you consent to receive text messages?',
    'Do you agree to receive SMS?',
    'May we text you?',
    'Do we have permission to text you?',
    'I authorize the company to contact my references',
    'I consent to a background check. I certify that all information provided is true.',
    'I agree to receive text messages about jobs and promotions',
    'Are you at least 21 years of age?',
    'I agree to a non-compete agreement',
    'I agree to the privacy policy',
    'I agree to comply with the company policies and to waive my right to a jury trial',
    '',
  ])('незнакомое решает кандидат: %s', (label) => expect(savedAnswerKeys(label, ALL)).toBeNull());

  it('ответа ещё нет — отклик ждёт его', () => {
    expect(savedAnswer('I agree to binding arbitration', { arbitration: true }, ALL)).toBe('yes');
    expect(savedAnswer('I agree to binding arbitration', {}, ALL)).toEqual({ missing: ['arbitration'] });
  });

  it('«нет» работодателю говорим только про SMS', () => {
    expect(savedAnswer('May we text you about your application?', { sms: false }, ALL)).toBe('no');
    // Под утверждением «нет» не поставить: такую галочку решает кандидат.
    expect(savedAnswer('I agree to receive text messages about my application', { sms: false }, ALL)).toBeNull();
    expect(savedAnswer('Are you at least 18 years of age?', { adult: false }, ALL)).toBeNull();
  });

  it('прежнее поручение на эти вопросы не отвечает', () => {
    const label = 'I consent to a background check.';
    expect(savedAnswerKeys(label, { policy: true, terms: false })).toBeNull();
    expect(savedAnswerKeys(label, { policy: false, terms: false })).toBeNull();
  });
});
