import ts from 'typescript';

/**
 * B859: проверка входа стала асинхронной. Пропущенный `await` превращает
 * «нет входа» в Promise, а он всегда истина. Линтер ловит условия, но не видит
 * сравнение с null, `??`, `?.`, колбэк в `.every/.some/.filter/.find` и функции,
 * объявленные как `=> unknown`. Эта проверка идёт по типам и ловит все четыре.
 */
export interface AsyncMisuse {
  readonly file: string;
  readonly line: number;
  readonly kind: 'condition' | 'nullish' | 'array-callback' | 'untyped-access-check';
  readonly text: string;
}

const ARRAY_PREDICATES = new Set(['every', 'some', 'filter', 'find', 'findIndex', 'findLast']);
const ACCESS_NAME = /^(require|authenticate|authorize|isAdmin|isSignedIn|signedIn|hasAdmin)/i;

function isPromiseLike(_checker: ts.TypeChecker, type: ts.Type): boolean {
  // Только настоящий Promise: FastifyReply тоже «thenable», но это не отложенный результат.
  const parts = type.isUnion() ? type.types : [type];
  return parts.some((part) => (part.getSymbol() ?? part.aliasSymbol)?.name === 'Promise');
}

const ACCESS_CALL =
  /^(require|authenticate|authorize|signedIn|isSignedIn|candidateOf|signedInCandidate|billingPrincipal|accountContext|candidateId|principalOf|resolveUser|hasAdmin|hasAutomation|hasPaid|youtubeEnabled|isUsernameTaken|getAccount|getUser|listUsers|getAdminPermission|getCandidate|listCareerPartner|getAssignedCareerPartner|isEnabled|hasPendingSetup|isLocked|readChallenge|consumeChallenge|passwordMatches|takeChallenge|recordUse|findByCredentialId|credentialIdsOf|passkeyProven|assignCandidateToPartner|removeCandidateFromPartner|setAdminPermission|listCareerPartnerCandidates|setUserRole|setUserBlocked|deleteUserByAdmin|updateUserByAdmin|adminSetUserPassword|listAudit|upsertSeedAccount|revokeOtherSessions|revokeAccountSession|candidateContact|recordConsent|recordAudit)/iu;

/**
 * Откуда взялся Promise: вызов проверки доступа или метода `authService`, либо
 * переменная, которой его присвоили без await. Кэши «ещё идущего» запроса
 * (`pending`, `running`) сюда не попадают: там Promise хранят намеренно.
 */
function comesFromAccessCall(checker: ts.TypeChecker, expression: ts.Expression, depth = 0): boolean {
  if (depth > 4) return false;
  const node = ts.isParenthesizedExpression(expression) ? expression.expression : expression;
  if (ts.isCallExpression(node)) {
    const callee = node.expression;
    const name = ts.isPropertyAccessExpression(callee) ? callee.name.text : callee.getText();
    return ACCESS_CALL.test(name) || callee.getText().includes('authService');
  }
  if (ts.isIdentifier(node)) {
    const declaration = checker.getSymbolAtLocation(node)?.valueDeclaration;
    const init = declaration && ts.isVariableDeclaration(declaration) ? declaration.initializer : undefined;
    return init ? comesFromAccessCall(checker, init, depth + 1) : false;
  }
  if (ts.isPropertyAccessExpression(node) || ts.isNonNullExpression(node)) {
    return comesFromAccessCall(checker, node.expression, depth + 1);
  }
  return false;
}

function isNullish(node: ts.Expression): boolean {
  return (
    node.kind === ts.SyntaxKind.NullKeyword ||
    (ts.isIdentifier(node) && node.text === 'undefined')
  );
}

function returnsOpaque(type: ts.TypeNode | undefined): boolean {
  if (!type) return false;
  return [ts.SyntaxKind.UnknownKeyword, ts.SyntaxKind.AnyKeyword, ts.SyntaxKind.VoidKeyword].includes(
    type.kind,
  );
}

function lineOf(node: ts.Node): number {
  return node.getSourceFile().getLineAndCharacterOfPosition(node.getStart()).line + 1;
}

function conditionOperands(node: ts.Node): readonly ts.Expression[] {
  if (ts.isIfStatement(node) || ts.isWhileStatement(node)) return [node.expression];
  if (ts.isConditionalExpression(node)) return [node.condition];
  if (ts.isPrefixUnaryExpression(node) && node.operator === ts.SyntaxKind.ExclamationToken) {
    return [node.operand];
  }
  if (ts.isBinaryExpression(node)) {
    const op = node.operatorToken.kind;
    if (op === ts.SyntaxKind.AmpersandAmpersandToken || op === ts.SyntaxKind.BarBarToken) {
      return [node.left];
    }
  }
  return [];
}

function nullishOperand(node: ts.Node): ts.Expression | null {
  if (ts.isBinaryExpression(node)) {
    const op = node.operatorToken.kind;
    if (op === ts.SyntaxKind.QuestionQuestionToken) return node.left;
    const compare = [
      ts.SyntaxKind.EqualsEqualsEqualsToken,
      ts.SyntaxKind.ExclamationEqualsEqualsToken,
      ts.SyntaxKind.EqualsEqualsToken,
      ts.SyntaxKind.ExclamationEqualsToken,
    ].includes(op);
    if (compare && isNullish(node.right)) return node.left;
    if (compare && isNullish(node.left)) return node.right;
  }
  if (ts.isPropertyAccessExpression(node) && node.questionDotToken) {
    // `notify?.(...)?.catch(...)`: необязательный метод, который сам и обрабатывает ошибку.
    return ['catch', 'then', 'finally'].includes(node.name.text) ? null : node.expression;
  }
  if (ts.isElementAccessExpression(node) && node.questionDotToken) return node.expression;
  if (ts.isCallExpression(node) && node.questionDotToken) return node.expression;
  return null;
}

function predicateCallback(node: ts.Node): ts.Expression | null {
  if (!ts.isCallExpression(node) || !ts.isPropertyAccessExpression(node.expression)) return null;
  if (!ARRAY_PREDICATES.has(node.expression.name.text)) return null;
  const first = node.arguments[0];
  return first && (ts.isArrowFunction(first) || ts.isFunctionExpression(first)) ? first : null;
}

function opaqueAccessCheck(node: ts.Node): ts.Node | null {
  if (!ts.isPropertySignature(node) && !ts.isMethodSignature(node)) return null;
  if (!ACCESS_NAME.test(node.name.getText())) return null;
  if (!/\/server\/(routes|auth|billing)\/|virtual-scan/u.test(node.getSourceFile().fileName)) return null;
  const type = ts.isPropertySignature(node) ? node.type : node.type;
  if (type && ts.isFunctionTypeNode(type)) return returnsOpaque(type.type) ? node : null;
  return ts.isMethodSignature(node) && returnsOpaque(node.type) ? node : null;
}

interface Hit {
  readonly node: ts.Node;
  readonly kind: AsyncMisuse['kind'];
}

function callbackHit(checker: ts.TypeChecker, node: ts.Node): Hit | null {
  const callback = predicateCallback(node);
  if (!callback) return null;
  const signature = checker.getSignaturesOfType(checker.getTypeAtLocation(callback), 0)[0];
  const body = callback.getText();
  const touchesAccess =
    ACCESS_CALL.test(body.replace(/^[^=]*=>\s*(async\s*)?/u, '').replace(/^\(?/u, '')) ||
    /\b(has|check|is)\w*(Permission|Admin|Access)\w*\(|authService/u.test(body) ||
    /^async\b/u.test(body);
  const promised =
    signature && isPromiseLike(checker, checker.getReturnTypeOfSignature(signature));
  return promised && touchesAccess ? { node: callback, kind: 'array-callback' } : null;
}

function hitsIn(checker: ts.TypeChecker, node: ts.Node): readonly Hit[] {
  const hits: Hit[] = [];
  const fromAccess = (expression: ts.Expression) =>
    isPromiseLike(checker, checker.getTypeAtLocation(expression)) &&
    comesFromAccessCall(checker, expression);
  for (const operand of conditionOperands(node)) {
    if (fromAccess(operand)) hits.push({ node: operand, kind: 'condition' });
  }
  const nullish = nullishOperand(node);
  if (nullish && fromAccess(nullish)) hits.push({ node: nullish, kind: 'nullish' });
  const callback = callbackHit(checker, node);
  if (callback) hits.push(callback);
  const opaque = opaqueAccessCheck(node);
  if (opaque) hits.push({ node: opaque, kind: 'untyped-access-check' });
  return hits;
}

export function scanAsyncMisuse(
  program: ts.Program,
  include: (file: string) => boolean,
): readonly AsyncMisuse[] {
  const checker = program.getTypeChecker();
  const found: AsyncMisuse[] = [];
  const visit = (node: ts.Node): void => {
    for (const { node: hit, kind } of hitsIn(checker, node)) {
      found.push({
        file: hit.getSourceFile().fileName,
        line: lineOf(hit),
        kind,
        text: hit.getText().split('\n')[0]?.slice(0, 120) ?? '',
      });
    }
    ts.forEachChild(node, visit);
  };
  for (const file of program.getSourceFiles()) {
    if (!file.isDeclarationFile && include(file.fileName)) visit(file);
  }
  return found;
}
