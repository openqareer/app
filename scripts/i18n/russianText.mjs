// B845: русские строки вне `t()`, до которых доходит код кабинета. Обходит импорты от экранов
// `src/features/b640` по объявлениям: соседняя функция того же файла, которую кабинет не зовёт,
// в счёт не идёт. Фраза с подстановками считается несколькими фрагментами.
import { existsSync, globSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

const CYRILLIC = /[а-яё]/iu;
/** Тесты и витрина `/app/kit` кандидату не показываются. */
const NOT_A_SCREEN = /\.(?:test|spec|contract)\.|showcase/iu;
const EVERYTHING = '*';

function resolveImport(from, specifier) {
  if (!specifier.startsWith('.')) return null;
  const base = path.join(path.dirname(from), specifier);
  const found = ['', '.ts', '.tsx', '/index.ts', '/index.tsx']
    .map((ending) => base + ending)
    .find((file) => /\.tsx?$/u.test(file) && existsSync(file) && statSync(file).isFile());
  return found ?? null;
}

function boundNames(binding) {
  if (ts.isIdentifier(binding)) return [binding.text];
  return binding.elements.flatMap((element) => (element.name ? boundNames(element.name) : []));
}

function readImport(statement, target, imports) {
  const clause = statement.importClause;
  if (!clause || clause.isTypeOnly) return;
  if (clause.name) imports.set(clause.name.text, { file: target, name: 'default' });
  const bindings = clause.namedBindings;
  if (!bindings) return;
  if (ts.isNamespaceImport(bindings)) {
    imports.set(bindings.name.text, { file: target, name: EVERYTHING });
    return;
  }
  for (const item of bindings.elements) {
    if (item.isTypeOnly) continue;
    imports.set(item.name.text, { file: target, name: (item.propertyName ?? item.name).text });
  }
}

function readExport(statement, file, module) {
  const target = statement.moduleSpecifier
    ? resolveImport(file, statement.moduleSpecifier.text)
    : file;
  if (!target || statement.isTypeOnly) return;
  if (!statement.exportClause) module.stars.push(target);
  else if (ts.isNamedExports(statement.exportClause)) {
    for (const item of statement.exportClause.elements) {
      const name = (item.propertyName ?? item.name).text;
      module.exports.set(item.name.text, { file: target, name });
    }
  }
}

function readDeclaration(statement, module) {
  if (ts.isVariableStatement(statement)) {
    for (const declaration of statement.declarationList.declarations) {
      for (const name of boundNames(declaration.name)) module.declarations.set(name, declaration);
    }
  } else if (ts.isExportAssignment(statement)) {
    module.declarations.set('default', statement);
  } else if (
    ts.isFunctionDeclaration(statement) ||
    ts.isClassDeclaration(statement) ||
    ts.isEnumDeclaration(statement)
  ) {
    const isDefault = statement.modifiers?.some(
      (modifier) => modifier.kind === ts.SyntaxKind.DefaultKeyword,
    );
    if (statement.name) module.declarations.set(statement.name.text, statement);
    if (isDefault) module.declarations.set('default', statement);
  }
}

function readModule(file) {
  const kind = file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
  const code = readFileSync(file, 'utf8');
  const source = ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, kind);
  const module = {
    source,
    imports: new Map(),
    exports: new Map(),
    declarations: new Map(),
    stars: [],
  };
  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement)) {
      const target = resolveImport(file, statement.moduleSpecifier.text);
      if (target) readImport(statement, target, module.imports);
    } else if (ts.isExportDeclaration(statement)) readExport(statement, file, module);
    else readDeclaration(statement, module);
  }
  return module;
}

const isPropertyName = (node) =>
  (ts.isPropertyAccessExpression(node.parent) || ts.isPropertyAssignment(node.parent)) &&
  node.parent.name === node;

const isTranslation = (node) =>
  ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 't';

const isText = (node) =>
  ts.isStringLiteralLike(node) ||
  ts.isTemplateHead(node) ||
  ts.isTemplateMiddle(node) ||
  ts.isTemplateTail(node) ||
  ts.isJsxText(node);

function dynamicImport(node, file) {
  const isImport =
    ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword;
  const [specifier] = isImport ? node.arguments : [];
  return specifier && ts.isStringLiteralLike(specifier)
    ? resolveImport(file, specifier.text)
    : null;
}

/** Русские фрагменты объявления и всё, на что оно ссылается. */
function readBody(file, name, module) {
  const texts = [];
  const next = [];
  const visit = (node) => {
    if (ts.isTypeNode(node) && !ts.isExpressionWithTypeArguments(node)) return;
    const loaded = dynamicImport(node, file);
    if (loaded) next.push({ file: loaded, name: EVERYTHING });
    if (isTranslation(node)) {
      node.arguments.slice(1).forEach(visit);
      return;
    }
    if (ts.isIdentifier(node) && !isPropertyName(node)) {
      const imported = module.imports.get(node.text);
      if (imported) next.push(imported);
      else if (module.declarations.has(node.text)) next.push({ file, name: node.text });
    }
    if (isText(node) && CYRILLIC.test(node.text) && !isPropertyName(node)) {
      const { line } = module.source.getLineAndCharacterOfPosition(node.getStart());
      const text = node.text.replace(/\s+/gu, ' ').trim();
      texts.push({ file, line: line + 1, declaration: name, text, position: node.pos });
    }
    ts.forEachChild(node, visit);
  };
  visit(module.declarations.get(name));
  return { texts, next };
}

/** Куда ведёт имя, которого в файле нет среди объявлений. */
function follow(file, name, module) {
  if (name === EVERYTHING) {
    const names = [...module.declarations.keys(), ...module.exports.keys()];
    return [
      ...names.map((item) => ({ file, name: item })),
      ...module.stars.map((item) => ({ file: item, name: EVERYTHING })),
    ];
  }
  const target = module.exports.get(name) ?? module.imports.get(name);
  if (!target) return module.stars.map((item) => ({ file: item, name }));
  // `export { a }` без пути ведёт в этот же файл, где `a` — импорт.
  return [target.file === file ? (module.imports.get(target.name) ?? target) : target];
}

/** Все русские фрагменты вне `t()`: файл, строка, объявление и текст. */
export function russianText(entries) {
  const modules = new Map();
  const visited = new Set();
  const found = new Map();
  const queue = entries.map((file) => ({ file: path.normalize(file), name: EVERYTHING }));
  while (queue.length > 0) {
    const { file, name } = queue.pop();
    const key = `${file}#${name}`;
    if (visited.has(key)) continue;
    visited.add(key);
    if (!modules.has(file)) modules.set(file, readModule(file));
    const module = modules.get(file);
    if (!module.declarations.has(name)) {
      queue.push(...follow(file, name, module));
      continue;
    }
    const { texts, next } = readBody(file, name, module);
    texts.forEach((item) => found.set(`${file}:${item.position}`, item));
    queue.push(...next);
  }
  return [...found.values()].sort((a, b) => a.file.localeCompare(b.file, 'en') || a.line - b.line);
}

/** Письма, Telegram и уведомления: экраны их не зовут, поэтому это отдельные входы. */
const LETTERS = [
  'server/auth/*Email.ts',
  'server/auth/emailPrivacyFooter.ts',
  'server/billing/billingReminderEmail.ts',
  'server/notifications/notificationDelivery.ts',
  'server/routes/{notification,telegramLinkState}Routes.ts',
];

/** Русский текст кабинета: от всех файлов нового кабинета и от писем кандидату. */
export const cabinetText = () =>
  russianText(
    globSync(['src/features/b640/**/*.{ts,tsx}', ...LETTERS])
      .filter((file) => !NOT_A_SCREEN.test(file))
      .sort(),
  );
