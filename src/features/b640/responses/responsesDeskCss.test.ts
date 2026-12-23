import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const css = readFileSync(join(__dirname, 'responses-desk.css'), 'utf8');

describe('B845: плашка «Автоотклики» и строка «Резюме прочитано»', () => {
  it('пока над страницей стоит строка про резюме, плашка не поднимается на неё', () => {
    expect(css).toMatch(
      /\.main:has\(> \.rimp\)[^{]*\.ot-wrap > \.ot-auto \{\s*position: static;\s*justify-self: end;/,
    );
  });
});
