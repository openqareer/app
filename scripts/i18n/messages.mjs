// B845: находит вызовы `t()` в коде. Lingui обычно делает это через макрос и Babel, но код экранов
// исполняют пять разных сборщиков, поэтому `t()` — обычная функция, а читает её этот разбор.
import { readFileSync } from 'node:fs';
import ts from 'typescript';

const T_MODULE = /(?:^|\/)i18n\/t(?:\.ts)?$/u;

/** Местное имя функции `t` из `shared/i18n/t`; чужая `t` словаря не касается. */
function translatorName(source) {
  for (const node of source.statements) {
    if (!ts.isImportDeclaration(node) || !T_MODULE.test(node.moduleSpecifier.text)) continue;
    const names = node.importClause?.namedBindings;
    if (!names || !ts.isNamedImports(names)) continue;
    const found = names.elements.find((item) => (item.propertyName ?? item.name).text === 't');
    if (found) return found.name.text;
  }
  return null;
}

function keyedMessage(node) {
  const fields = new Map(
    node.properties
      .filter((item) => ts.isPropertyAssignment(item) && ts.isStringLiteralLike(item.initializer))
      .map((item) => [item.name.getText(), item.initializer.text]),
  );
  const id = fields.get('id');
  const message = fields.get('message');
  return id && message && node.properties.length === 2 ? { id, message } : null;
}

function readMessage(argument) {
  if (argument && ts.isStringLiteralLike(argument)) {
    return { id: argument.text, message: argument.text };
  }
  return argument && ts.isObjectLiteralExpression(argument) ? keyedMessage(argument) : null;
}

function insideFunction(node) {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (ts.isFunctionLike(parent)) return true;
  }
  return false;
}

/** Сообщения файла: ключ, русский текст, место и стоит ли вызов на уровне модуля. */
export function messagesIn(filename, code) {
  // Разбор всего дерева долгий, а `t()` зовут немногие файлы.
  if (!code.includes('i18n/t')) return [];
  const kind = filename.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const source = ts.createSourceFile(filename, code, ts.ScriptTarget.Latest, true, kind);
  const name = translatorName(source);
  if (!name) return [];
  const found = [];
  const visit = (node) => {
    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === name
    ) {
      const position = source.getLineAndCharacterOfPosition(node.getStart(source));
      const message = readMessage(node.arguments[0]);
      if (!message) {
        throw new Error(
          `${filename}:${position.line + 1}: первый аргумент t() — строка или { id, message } без подстановок`,
        );
      }
      found.push({
        ...message,
        line: position.line + 1,
        column: position.character,
        moduleLevel: !insideFunction(node),
      });
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

const isSource = (filename) =>
  /\.tsx?$/u.test(filename) && !/\.(?:test|spec|contract|d)\.tsx?$/u.test(filename);

/** Извлекатель для `lingui extract`. */
export const extractor = {
  match: isSource,
  extract(filename, code, onMessage) {
    for (const { id, message, line, column } of messagesIn(filename, code)) {
      onMessage({ id, message, origin: [filename, line, column] });
    }
  },
};

export function collectMessages(files) {
  return files
    .filter(isSource)
    .flatMap((file) =>
      messagesIn(file, readFileSync(file, 'utf8')).map((message) => ({ ...message, file })),
    );
}
