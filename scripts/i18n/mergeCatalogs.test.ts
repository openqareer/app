// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { mergeTranslations } from './mergeCatalogs.mjs';

const HEADER = 'msgid ""\nmsgstr ""\n"Language: en\\n"\n';
const po = (texts: Record<string, string>) =>
  `${HEADER}${Object.entries(texts)
    .map(([id, text]) => `\n#: src/a.ts:1\nmsgid "${id}"\nmsgstr "${text}"\n`)
    .join('')}`;

describe('B845: сведение словарей двух веток', () => {
  const merge = (
    now: Record<string, string>,
    base: Record<string, string>,
    ours: Record<string, string>,
    theirs: Record<string, string>,
  ) => mergeTranslations(po(now), { base: po(base), ours: po(ours), theirs: po(theirs) });

  it('берёт правку той ветки, которая меняла перевод', () => {
    const base = { Роли: 'Roles', Письмо: 'Letter' };
    const { merged, disputed } = merge(
      base,
      base,
      { Роли: 'Target roles', Письмо: 'Letter' },
      { Роли: 'Roles', Письмо: 'Cover letter' },
    );
    expect(merged).toBe(po({ Роли: 'Target roles', Письмо: 'Cover letter' }));
    expect(disputed).toEqual([]);
  });

  it('заполняет новые ключи обеих веток', () => {
    const { merged } = merge({ Наш: '', Их: '' }, {}, { Наш: 'Ours' }, { Их: 'Theirs' });
    expect(merged).toBe(po({ Наш: 'Ours', Их: 'Theirs' }));
  });

  it('оставляет наш перевод и сообщает о споре, если меняли обе', () => {
    const { merged, disputed } = merge({ Да: 'Yes' }, { Да: 'Yes' }, { Да: 'OK' }, { Да: 'Sure' });
    expect(merged).toBe(po({ Да: 'OK' }));
    expect(disputed).toEqual([{ id: '"Да"', ours: '"OK"', theirs: '"Sure"' }]);
  });

  it('не портит кавычки, доллары и записи в несколько строк', () => {
    const wrapped = `${HEADER}\nmsgid ""\n"Первая\\n"\n"вторая"\nmsgstr ""\n"First\\n"\n"second"\n`;
    const quoted = po({ 'Своя «\\"а\\"»': 'From $& \\"a\\"' });
    for (const text of [wrapped, quoted]) {
      const empty = text.replace(/First.*\n.*second|From.*a\\"/u, '');
      expect(mergeTranslations(text, { base: empty, ours: text, theirs: text }).merged).toBe(text);
    }
  });
});
