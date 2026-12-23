import { describe, expect, it } from 'vitest';
import { withEnglishThousands } from './englishNumbers';

describe('тысячи в английском тексте', () => {
  it.each([
    [
      'Shipped 1 340 code changes and 1\u00a0900 test files.',
      'Shipped 1,340 code changes and 1,900 test files.',
    ],
    [
      'Indexed 1 200 000 listings from 64\u202f000 sources.',
      'Indexed 1,200,000 listings from 64,000 sources.',
    ],
    ['Grew revenue to $12 500 a month.', 'Grew revenue to $12,500 a month.'],
    ['Shipped a lot (1 340 changes).', 'Shipped a lot (1,340 changes).'],
    ['Raised the receipt from 1 900–2 600.', 'Raised the receipt from 1,900–2,600.'],
  ])('%s', (text, fixed) => {
    expect(withEnglishThousands(text)).toBe(fixed);
  });

  it.each([
    'Call +7 900 123 45 67.',
    'Hotline 8 800 555 35 35.',
    'Phone: 495 123 456.',
    '+44 123 456 789',
    'Office (495) 123 456',
    'Reach 800 555-35-35',
    'In 2024 300 clients joined.',
    'Since May 12 300 stores opened.',
    'Ran it from 2019 2021.',
    'Released on 12 05 2024.',
    'Held 1,340 and 64,000 as they are.',
    'Grew by 1.5 million in 2025.',
  ])('не трогает: %s', (text) => {
    expect(withEnglishThousands(text)).toBe(text);
  });
});
