import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(__dirname, 'apply.css'), 'utf8');

describe('B787: колонка резюме шага отклика', () => {
  it('правило a01c «на всю ширину» не растягивает колонку «Резюме» отклика под вакансию', () => {
    const wide = css
      .split('\n')
      .filter((line) => line.includes('.hh2-top)') && line.includes('grid-column: 1 / -1'));
    expect(wide.length).toBeGreaterThan(0);
    for (const line of wide) expect(line).toContain(':not(.cv-lead)');
  });
});

describe('B868: карточка отправки на широком окне', () => {
  const wide = readFileSync(join(__dirname, 'wide/apply-wide.css'), 'utf8');

  it('длинная строка результата переносится и не растягивает колонку', () => {
    expect(wide).toMatch(/\.ap-w-card\.ap-w-send \{\s*grid-template-columns: minmax\(0, 1fr\);/);
    expect(wide).toMatch(/\.res-row \.res-t \{\s*white-space: normal;/);
  });
});

describe('B845: «Письмо одобрено» в широком окне', () => {
  const wide = readFileSync(join(__dirname, 'wide/apply-wide.css'), 'utf8');

  it('пояснение стоит своей строкой, а не слитно с заголовком', () => {
    expect(wide).toMatch(/\.ap-wide \.ap-entry b \{\s*display: flex;/);
  });
});
