// B845: вид словарей, при котором ветки с разными новыми строками сливаются без конфликта.
// В `.po` нет номеров строк, записи идут по файлу-источнику и ключу; в `.ts` та же очерёдность,
// по одной записи на строку. Строка кончается обратной косой чертой: в сборку переносы не попадают.
//   node scripts/i18n/catalogForm.mjs — переписать собранные словари после `lingui compile`
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { formatter } from '@lingui/format-po';
import ts from 'typescript';

const CATALOGS = 'shared/i18n/catalogs';
const LANGUAGES = ['de', 'en', 'es', 'fr', 'pt-BR'];
/** Запись без источника стоит после всех файлов. */
const NO_FILE = '\uffff';

const collator = new Intl.Collator('en-US');
const before = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const firstFile = (entry) =>
  (entry.origin ?? []).map(([file]) => file).sort(before)[0] ?? NO_FILE;

/**
 * Порядок `lingui extract`. Одного ключа мало: строки разных задач оказываются соседними по
 * алфавиту, и git не может их свести. Строки разных файлов стоят в разных местах словаря.
 */
export const byFileThenKey = (a, b) =>
  before(firstFile(a.entry), firstFile(b.entry)) || collator.compare(a.messageId, b.messageId);

/** JSON словаря из `.ts`: из нового вида и из одной строки, которую пишет lingui. */
export function catalogJson(source) {
  const file = ts.createSourceFile('catalog.ts', source, ts.ScriptTarget.Latest, false);
  let found;
  const visit = (node) => {
    if (found !== undefined) return;
    if (ts.isCallExpression(node) && node.expression.getText(file) === 'JSON.parse') {
      found = node.arguments[0]?.text;
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  if (found === undefined) throw new Error('В словаре нет JSON.parse со строкой');
  return found;
}

const quoted = (text) => text.replace(/\\/gu, '\\\\').replace(/'/gu, "\\'");

/** Исходник собранного словаря; записи идут в порядке `ids`, остальные — в конце. */
export function catalogSource(json, ids = []) {
  const messages = JSON.parse(json);
  const order = [...new Set([...ids, ...Object.keys(messages)])].filter((id) =>
    Object.hasOwn(messages, id),
  );
  const lines = order.map((id) => quoted(`${JSON.stringify(id)}:${JSON.stringify(messages[id])}`));
  return [
    `/*eslint-disable*/import type{Messages}from"@lingui/core";export const messages=JSON.parse('{\\`,
    ...lines.map((line, index) => `${line}${index === lines.length - 1 ? '' : ','}\\`),
    `}')as Messages;`,
    '',
  ].join('\n');
}

function main() {
  const po = formatter({ origins: false });
  for (const language of LANGUAGES) {
    const stored = readFileSync(`${CATALOGS}/${language}.po`, 'utf8');
    const ids = Object.keys(po.parse(stored, { locale: language, sourceLocale: 'ru' }));
    const file = `${CATALOGS}/${language}.ts`;
    writeFileSync(file, catalogSource(catalogJson(readFileSync(file, 'utf8')), ids));
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
