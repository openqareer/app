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
    ['I consent to a background check. I agree to binding arbitration.', ['background', 'arbitration']],
    ['I consent to a background check. I agree to the privacy policy.', ['background']],
  ])('%s → %j', (label, keys) => expect(savedAnswerKeys(label, ALL)).toEqual(keys));

  it.each([
    'I consent to a background check and to receive offers',
    'I consent to a background check. I agree to relocate.',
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

  it('составная подпись ставится, только если разрешены все части', () => {
    const label = 'I consent to a background check. I agree to binding arbitration.';
    expect(savedAnswer(label, { background: true, arbitration: true }, ALL)).toBe('yes');
    expect(savedAnswer(label, { background: true }, ALL)).toEqual({ missing: ['arbitration'] });
    expect(savedAnswer(label, { background: true, arbitration: false }, ALL)).toBeNull();
  });

  it('«нет» работодателю говорим только про SMS', () => {
    expect(savedAnswer('May we text you about your application?', { sms: false }, ALL)).toBe('no');
    // Под утверждением «нет» не поставить: такую галочку решает кандидат.
    expect(savedAnswer('I agree to receive text messages about my application', { sms: false }, ALL)).toBeNull();
    expect(savedAnswer('Are you at least 18 years of age?', { adult: false }, ALL)).toBeNull();
  });

  it('прежнее поручение на эти вопросы не отвечает', () => {
    const label = 'I consent to a background check. I agree to the privacy policy.';
    expect(savedAnswerKeys(label, { policy: true, terms: false })).toBeNull();
    expect(savedAnswerKeys(label, { policy: false, terms: false })).toBeNull();
  });
});
