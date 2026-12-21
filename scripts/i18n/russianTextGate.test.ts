// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { russianText } from './russianText.mjs';
import { gateProblems, sortFound } from './russianTextGate.mjs';

let root = '';

function write(name: string, code: string): string {
  const file = path.join(root, name);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, code);
  return file;
}

const texts = (entry: string) => russianText([entry]).map((item) => item.text);

describe('B845: русский текст, до которого доходит экран', () => {
  beforeEach(() => {
    root = mkdtempSync(path.join(tmpdir(), 'russian-text-'));
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it('видит строки, шаблоны и разметку, но не t() и не комментарии', () => {
    const entry = write(
      'screen.tsx',
      "// Тема\nexport const a = <p title=\"Язык\">Тема{t('Готово', { name: 'Имя' })}{`Счёт ${n}`}</p>;",
    );
    expect(texts(entry).sort()).toEqual(['Имя', 'Счёт', 'Тема', 'Язык']);
  });

  it('идёт за импортами до использованного объявления и не считает соседние', () => {
    write('model.ts', "export const used = () => 'Нужно';\nexport const unused = () => 'Лишнее';");
    write('index.ts', "export { used as label } from './model';");
    const entry = write('screen.ts', "import { label } from './index';\nexport const a = label();");
    expect(texts(entry)).toEqual(['Нужно']);
  });

  it('идёт за отложенной загрузкой и не идёт за типами', () => {
    write('lazy.ts', "export default 'Экран';");
    write('types.ts', "export const text = 'Тип';\nexport type Kind = 'а';");
    const entry = write(
      'screen.ts',
      "import type { Kind } from './types';\nexport const a = (kind: Kind) => import('./lazy');",
    );
    expect(texts(entry)).toEqual(['Экран']);
  });
});

describe('B845: число русских фрагментов может только падать', () => {
  const item = { file: 'a.ts', line: 3, declaration: 'title', text: 'Тема' };

  it('роняет сборку на новой строке и называет её место', () => {
    expect(gateProblems([item], [], {})).toEqual([
      'a.ts: 1 русских фрагментов вне t(), можно 0',
      '  a.ts:3 Тема',
    ]);
  });

  it('требует записать меньшее число', () => {
    expect(gateProblems([item], [], { 'a.ts': 2 })).toHaveLength(1);
    expect(gateProblems([item], [], { 'a.ts': 1 })).toEqual([]);
  });

  it('исключение действует на объявление или файл, лишнее надо убрать', () => {
    expect(sortFound([item], { 'a.ts#title': 'слово для разбора' }).left).toEqual([]);
    expect(sortFound([item], { 'a.ts#other': 'причина' })).toEqual({
      left: [item],
      unused: ['a.ts#other'],
    });
  });
});
