import { describe, expect, it } from 'vitest';
import {
  NORMALIZED_MEMO_MAX,
  NORMALIZED_MEMO_TEXT_MAX,
  calculateVacancyFingerprint,
  normalizeTextForComparison,
  normalizedTextMemoHolds,
  normalizedTextMemoSize,
} from './vacancyFingerprint';

describe('Vacancy Fingerprint & Normalization', () => {
  it('normalizes text by stripping punctuation, extra whitespace and lowercasing', () => {
    const raw = '  Senior Fullstack Engineer (React / Node.js)   ';
    const normalized = normalizeTextForComparison(raw);
    expect(normalized).toBe('senior fullstack engineer react node.js');
  });

  it('generates consistent SHA-256 fingerprint for identical vacancy data', () => {
    const vacancy1 = {
      title: 'Senior Frontend Developer',
      company: 'Acme Corp',
      description: 'We are looking for a React + TypeScript pro to build our web app.',
      location: 'Remote',
    };
    const vacancy2 = {
      title: '  senior frontend developer ',
      company: 'ACME CORP',
      description: 'We are looking for a React + TypeScript pro to build our web app.',
      location: 'remote',
    };
    const hash1 = calculateVacancyFingerprint(vacancy1);
    const hash2 = calculateVacancyFingerprint(vacancy2);
    expect(hash1).toHaveLength(64);
    expect(hash1).toBe(hash2);
  });

  it('generates different fingerprints for distinct companies or titles', () => {
    const v1 = {
      title: 'Product Manager',
      company: 'Company A',
      description: 'Lead B2B products.',
    };
    const v2 = {
      title: 'Product Manager',
      company: 'Company B',
      description: 'Lead B2B products.',
    };
    expect(calculateVacancyFingerprint(v1)).not.toBe(calculateVacancyFingerprint(v2));
  });
});

describe('B702: short texts are normalized once (prod 16.12: 2.4 s of a 20 s profile, the candidate skills again for every vacancy)', () => {
  const MEMO = 'memo probe';

  it('gives the same text as a fresh normalization, long and short', () => {
    const long = `Ответственность: ${'Python, SQL; '.repeat(40)}`;
    for (const text of ['  Node.js / React  ', 'C++ (STL)', '', long]) {
      const direct = text
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s.]/gu, ' ')
        .replace(/\s+/g, ' ')
        .trim();
      expect(normalizeTextForComparison(text)).toBe(direct);
      expect(normalizeTextForComparison(text)).toBe(direct);
    }
  });

  it('keeps a short text and leaves a long one out, so a description does not fill the memory', () => {
    const before = normalizedTextMemoSize();
    normalizeTextForComparison(`${MEMO} short`);
    expect(normalizedTextMemoSize()).toBe(before + 1);
    normalizeTextForComparison(`${MEMO} long ${'x'.repeat(NORMALIZED_MEMO_TEXT_MAX)}`);
    expect(normalizedTextMemoSize()).toBe(before + 1);
  });

  it('is bounded, and a text read again stays while titles come and go', () => {
    const hot = `${MEMO} hot skill`;
    normalizeTextForComparison(hot);
    for (let index = 0; index < NORMALIZED_MEMO_MAX * 2; index += 1) {
      normalizeTextForComparison(`${MEMO} title ${index}`);
      if (index % 100 === 0) normalizeTextForComparison(hot);
    }
    expect(normalizedTextMemoSize()).toBeLessThanOrEqual(NORMALIZED_MEMO_MAX);
    expect(normalizedTextMemoHolds(hot)).toBe(true);
    expect(normalizedTextMemoHolds(`${MEMO} title 0`)).toBe(false);
  });
});
