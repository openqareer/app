import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

/** B947: выключенные автоотклики прячут только свою строку, а не строку поручения рядом. */
describe('n05: выключенные действия в группе «Действия от вашего имени»', () => {
  it.each(['account.css', 'account-390-data.css'])('%s', (file) => {
    const css = readFileSync(join(import.meta.dirname, file), 'utf8');
    const groupRules = css.match(/[^{}]*\.set-group:has\(\[data-auto='off'\]\)[^{}]*(?=\{)/g) ?? [];
    expect(groupRules.length).toBeGreaterThan(0);
    for (const rule of groupRules) {
      expect(rule).toContain(":not(:has(.set-list > li:not([data-auto='off'])))");
    }
    expect(css).toContain("li[data-auto='off']");
  });
});
