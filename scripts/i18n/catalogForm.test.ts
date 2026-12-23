// @vitest-environment node
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { byFileThenKey, catalogJson, catalogSource } from './catalogForm.mjs';

const entry = (messageId: string, ...files: string[]) => ({
  messageId,
  entry: { origin: files.map((file) => [file, 1] as const) },
});

type Entry = ReturnType<typeof entry>;

const directory = mkdtempSync(join(tmpdir(), 'openqareer-catalog-'));
afterAll(() => rmSync(directory, { recursive: true, force: true }));

/** Собранный словарь записей в принятом порядке. */
function compiled(entries: readonly Entry[]): string {
  const ids = [...entries].sort(byFileThenKey).map(({ messageId }) => messageId);
  return catalogSource(JSON.stringify(Object.fromEntries(ids.map((id) => [id, [id]]))));
}

/** Слияние двух веток тем же трёхсторонним алгоритмом, что у git; конфликт роняет команду. */
function mergeFile(ours: string, base: string, theirs: string): string {
  const paths = [ours, base, theirs].map((text, index) => {
    const path = join(directory, `${index}.ts`);
    writeFileSync(path, text);
    return path;
  });
  return execFileSync('git', ['merge-file', '-p', ...paths], { encoding: 'utf8' });
}

describe('собранный словарь: одна запись на строку', () => {
  const awkward = {
    'Кавычки «"»': ['He said "no"'],
    'Апостроф': ["don't ${x} `y` \\ z"],
    'Перенос\nстроки': ['line\nbreak\u2028end'],
    '{n} шаг': [['n', 'plural', { one: ['#'], other: ['#'] }]],
  };

  it('читается обратно без потерь и пишет каждый ключ своей строкой', () => {
    const source = catalogSource(JSON.stringify(awkward));
    expect(JSON.parse(catalogJson(source))).toEqual(awkward);
    expect(source.split('\n')).toHaveLength(Object.keys(awkward).length + 3);
  });

  it('читает и старый вид — одну строку от lingui', () => {
    const old = `/*eslint-disable*/import type{Messages}from"@lingui/core";export const messages=JSON.parse(${JSON.stringify(JSON.stringify(awkward))})as Messages;`;
    expect(JSON.parse(catalogJson(old))).toEqual(awkward);
  });
});

describe('порядок записей: по файлу-источнику, потом по ключу', () => {
  it('берёт первый из файлов записи, запись без источника ставит в конец', () => {
    const sorted = [
      entry('Б', 'src/b.ts'),
      entry('Я', 'src/c.ts', 'src/a.ts'),
      entry('без источника'),
      entry('А', 'src/b.ts'),
    ].sort(byFileThenKey);
    expect(sorted.map(({ messageId }) => messageId)).toEqual(['Я', 'А', 'Б', 'без источника']);
  });

  const base = [entry('Один', 'src/a.ts'), entry('Три', 'src/b.ts'), entry('Пять', 'src/c.ts')];

  it('новые строки из разных файлов сливаются без конфликта, даже соседние по алфавиту', () => {
    const merged = mergeFile(
      compiled([...base, entry('Новая А', 'src/a.ts')]),
      compiled(base),
      compiled([...base, entry('Новая Б', 'src/b.ts')]),
    );
    expect(Object.keys(JSON.parse(catalogJson(merged)))).toHaveLength(5);
  });

  it('одна и та же новая строка из двух веток не ломает чтение', () => {
    const merged = mergeFile(
      compiled([...base, entry('Отмена', 'src/a.ts')]),
      compiled(base),
      compiled([...base, entry('Отмена', 'src/b.ts')]),
    );
    expect(Object.keys(JSON.parse(catalogJson(merged)))).toHaveLength(4);
  });
});
