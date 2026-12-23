import { describe, expect, it } from 'vitest';
import type { ParsedResume } from '../../src/features/workspace/resumeParser';
import { withStoredPeriods } from './keptPeriods';

const read = (employer: string, title: string) =>
  ({ experience: [{ employer, title, responsibilities: [] }] }) as unknown as ParsedResume;
const saved = (place: { readonly employer?: string; readonly title?: string }) => [
  { id: '1', chronologyMemoryId: 'm', current: false, bulletMemoryIds: [], startDate: '2019', ...place },
];

describe('B868: сохранённые периоды мест', () => {
  it('то же место без дат берёт сохранённый период', () => {
    const resume = withStoredPeriods(read('Россети', 'CIO'), saved({ employer: 'россети', title: 'CIO' }));
    expect(resume.experience[0]!.startDate).toBe('2019');
  });

  it('место без компании и должности чужой период не берёт', () => {
    const resume = withStoredPeriods(read('', ''), saved({}));
    expect(resume.experience[0]!.startDate).toBeUndefined();
  });
});
