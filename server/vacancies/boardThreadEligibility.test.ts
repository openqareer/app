import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import ts from 'typescript';
import { describe, expect, it } from 'vitest';
import { readsInThread } from './boardFetchThread';
import type { VacancySourceConfig } from '../domain/unifiedVacancy';

/**
 * B903: площадка с паузой, отказами или курсором в памяти адаптера в потоке получила бы вторую
 * очередь, то есть двойной темп. Список таких площадок сверяется с кодом: от каждой ветки
 * `provider === '…'` обходятся все функции, до которых она дотягивается.
 */

/** Их состояние общее с главным потоком или не про темп площадки. */
const SHARED_WITH_MAIN = [
  'atsRequestPacing',
  'atsBoardSourceFetchers',
  'syncStages',
  // место чтения и суточный счёт лежат в базе; поток открывает своё подключение к ней
  'readingPosition',
  // пороги размера ответа: меняются только тестами
  'vacancyResponse',
];
/** Всё, что заводит свою очередь к площадке. */
const PACER_FACTORIES = new Set(['createFeedClient', 'createPlatformPacer']);

interface Declaration {
  readonly file: string;
  readonly node: ts.Node;
  readonly holdsState: boolean;
}

interface Module {
  readonly source: ts.SourceFile;
  readonly own: ReadonlyMap<string, Declaration>;
  readonly imported: ReadonlyMap<string, { readonly file: string; readonly name: string }>;
}

const modules = new Map<string, Module>();

function isEmptyCollection(node: ts.Expression | undefined): boolean {
  return (
    node !== undefined &&
    ts.isNewExpression(node) &&
    /^(Weak)?(Map|Set)$/u.test(node.expression.getText()) &&
    (node.arguments?.length ?? 0) === 0
  );
}

function declarationsOf(file: string, statement: ts.Statement): [string, Declaration][] {
  if (ts.isFunctionDeclaration(statement) && statement.name)
    return [[statement.name.text, { file, node: statement, holdsState: false }]];
  if (ts.isClassDeclaration(statement) && statement.name)
    return [[statement.name.text, { file, node: statement, holdsState: false }]];
  if (!ts.isVariableStatement(statement)) return [];
  const mutable = (statement.declarationList.flags & ts.NodeFlags.Const) === 0;
  return statement.declarationList.declarations.map((item) => [
    item.name.getText(),
    { file, node: item, holdsState: mutable || isEmptyCollection(item.initializer) },
  ]);
}

function moduleAt(file: string): Module {
  const cached = modules.get(file);
  if (cached) return cached;
  const source = ts.createSourceFile(
    file,
    readFileSync(file, 'utf8'),
    ts.ScriptTarget.Latest,
    true,
  );
  const own = new Map(source.statements.flatMap((statement) => declarationsOf(file, statement)));
  const imported = new Map<string, { file: string; name: string }>();
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement) || statement.importClause?.isTypeOnly) continue;
    const from = (statement.moduleSpecifier as ts.StringLiteral).text;
    const names = statement.importClause?.namedBindings;
    if (!from.startsWith('.') || !names || !ts.isNamedImports(names)) continue;
    for (const element of names.elements)
      imported.set(element.name.text, {
        file: `${resolve(dirname(file), from)}.ts`,
        name: (element.propertyName ?? element.name).text,
      });
  }
  const module = { source, own, imported };
  modules.set(file, module);
  return module;
}

/** Ветки `provider === '…'` проверяются каждая отдельно, в общий путь они не входят. */
const isProviderBranch = (node: ts.Node): boolean =>
  ts.isIfStatement(node) && providersIn(node.expression).length > 0;

function identifiersIn(node: ts.Node, skip?: (node: ts.Node) => boolean): string[] {
  const names: string[] = [];
  const visit = (child: ts.Node): void => {
    if (ts.isTypeNode(child) || skip?.(child)) return;
    if (ts.isIdentifier(child)) names.push(child.text);
    ts.forEachChild(child, visit);
  };
  visit(node);
  return names;
}

/** Первая причина, по которой кусок кода держит темп у себя; `undefined` — не держит. */
function ownPace(
  file: string,
  node: ts.Node,
  skip?: (node: ts.Node) => boolean,
  seen = new Set<ts.Node>(),
): string | undefined {
  const module = moduleAt(file);
  for (const name of identifiersIn(node, skip)) {
    if (PACER_FACTORIES.has(name)) return name;
    const target = module.imported.get(name);
    const declaration = target ? moduleAt(target.file).own.get(target.name) : module.own.get(name);
    if (!declaration || seen.has(declaration.node)) continue;
    if (SHARED_WITH_MAIN.some((shared) => declaration.file.endsWith(`/${shared}.ts`))) continue;
    if (declaration.holdsState) return name;
    seen.add(declaration.node);
    const inner = ownPace(declaration.file, declaration.node, skip, seen);
    if (inner) return `${name} → ${inner}`;
  }
  return undefined;
}

/** `isXxxProvider(…)`: площадки — строки из объявления функции и того, на что она ссылается. */
function guardProviders(file: string, name: string): string[] {
  const target = moduleAt(file).imported.get(name);
  const home = target?.file ?? file;
  const own = moduleAt(home).own;
  const declaration = own.get(target?.name ?? name);
  if (!declaration) return [];
  const found: string[] = [];
  const collect = (node: ts.Node, deeper: boolean): void => {
    if (ts.isStringLiteral(node)) found.push(node.text);
    if (deeper && ts.isIdentifier(node)) {
      const referenced = own.get(node.text);
      if (referenced && referenced !== declaration) collect(referenced.node, false);
    }
    ts.forEachChild(node, (child) => collect(child, deeper));
  };
  collect(declaration.node, true);
  return found;
}

function providersIn(condition: ts.Node): string[] {
  const found: string[] = [];
  const visit = (node: ts.Node): void => {
    if (
      ts.isBinaryExpression(node) &&
      node.operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken &&
      /provider$/u.test(node.left.getText()) &&
      ts.isStringLiteral(node.right)
    )
      found.push(node.right.text);
    if (ts.isCallExpression(node) && /^is\w+Provider$/u.test(node.expression.getText()))
      found.push(...guardProviders(node.getSourceFile().fileName, node.expression.getText()));
    ts.forEachChild(node, visit);
  };
  visit(condition);
  return found;
}

const atsBoard = (provider: string): VacancySourceConfig =>
  ({ type: 'json_api', id: `ats-${provider}-acme` }) as VacancySourceConfig;

function branches(file: string): { provider: string; body: ts.Node }[] {
  const found: { provider: string; body: ts.Node }[] = [];
  const visit = (node: ts.Node): void => {
    if (ts.isIfStatement(node))
      for (const provider of providersIn(node.expression))
        found.push({ provider, body: node.thenStatement });
    ts.forEachChild(node, visit);
  };
  visit(moduleAt(file).source);
  return found;
}

describe('B903: площадки со своим темпом не читаются потоком', () => {
  const fetcher = join(__dirname, 'multiSourceFetcher.ts');
  const paced = branches(fetcher)
    .map(({ provider, body }) => ({ provider, reason: ownPace(fetcher, body) }))
    .filter((item) => item.reason !== undefined);

  it('разбор кода видит все три вида своего темпа', () => {
    const found = paced.map((item) => item.provider);
    // очередь в модуле, клиент лент freehire, общий помощник площадок
    expect(found).toEqual(
      expect.arrayContaining(['tenstreet', 'oracle', 'workstream', 'applicantpro']),
    );
  });

  it('общий путь, по которому идут площадки без своей ветки, темп у себя не держит', () => {
    const general = moduleAt(fetcher).own.get('fetchJsonApi');
    expect(general).toBeDefined();
    expect(ownPace(fetcher, general!.node, isProviderBranch)).toBeUndefined();
  });

  it('каждая такая площадка остаётся в главном потоке', () => {
    const inThread = paced.filter(({ provider }) => readsInThread(atsBoard(provider)));
    expect([...new Set(inThread.map((item) => `'${item.provider}',`))].join(' ')).toBe('');
  });
});
