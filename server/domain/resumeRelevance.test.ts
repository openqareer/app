import { expect, it } from 'vitest';
import { relevanceScore } from './resumeRelevance';

it('B955: одна строка по одной вакансии оценивается один раз, другая вакансия — заново', () => {
  let reads = 0;
  const vacancy = (requirement: string) => ({
    evidence: [],
    mustHaves: [],
    get requirements() {
      reads += 1;
      return [requirement];
    },
  });
  const kubernetes = vacancy('Kubernetes');
  const line = 'Перевела платформу на Kubernetes';
  expect(relevanceScore(kubernetes, line, 'a')).toBeGreaterThan(0);
  expect(relevanceScore(kubernetes, line, 'a')).toBeGreaterThan(0);
  expect(reads).toBe(1);
  expect(relevanceScore(kubernetes, 'Вела найм', 'b')).toBe(0);
  expect(relevanceScore(vacancy('Go'), line, 'a')).toBe(0);
});
