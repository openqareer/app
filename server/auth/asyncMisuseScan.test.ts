import { describe, expect, it } from 'vitest';
import ts from 'typescript';
import { resolve } from 'node:path';
import { scanAsyncMisuse } from './asyncMisuseScan';

function programOf(source: string): ts.Program {
  const name = resolve('virtual-scan.ts');
  const host = ts.createCompilerHost({});
  const original = host.getSourceFile.bind(host);
  host.getSourceFile = (file, languageVersion) =>
    file === name ? ts.createSourceFile(file, source, languageVersion) : original(file, languageVersion);
  host.fileExists = ((exists) => (file: string) => file === name || exists(file))(host.fileExists.bind(host));
  return ts.createProgram([name], { strict: true, noEmit: true, target: ts.ScriptTarget.ES2022 }, host);
}

const scan = (source: string) => scanAsyncMisuse(programOf(source), (f) => f.endsWith('virtual-scan.ts'));

describe('сканер пропущенного await (B859)', () => {
  const prelude = 'declare function requireAdmin(): Promise<{ id: string } | null>;\ndeclare function hasAdminPermission(): Promise<boolean>;\n';

  it('ловит условие, сравнение с null, ?? и ?. на Promise', () => {
    const found = scan(`${prelude}
      function f() {
        if (!requireAdmin()) return;
        const a = requireAdmin() === null;
        const b = requireAdmin() ?? 1;
        return [a, b];
      }`);
    expect(found.map((x) => x.kind).sort()).toEqual(['condition', 'nullish', 'nullish']);
  });

  it('ловит колбэк every/some/filter, который возвращает Promise', () => {
    const found = scan(`${prelude}
      const ok = [1].every(async () => true);
      const some = [1].some(() => hasAdminPermission());`);
    expect(found.filter((x) => x.kind === 'array-callback')).toHaveLength(2);
  });

  it('ловит проверку доступа с типом результата unknown, any или void', () => {
    const found = scan(`
      interface Deps {
        readonly requireAdmin: (request: string) => unknown;
        readonly authenticate: (token: string) => any;
        authorizeUser(id: string): void;
        readonly requireOk: (request: string) => Promise<string | null>;
      }`);
    expect(found.filter((x) => x.kind === 'untyped-access-check')).toHaveLength(3);
  });

  it('ловит пропущенный await у проверок двухфакторной защиты (B859)', () => {
    const found = scan(`
      declare const factor: { isEnabled(id: string): Promise<boolean>; isLocked(id: string): Promise<boolean>; readChallenge(t: string): Promise<{ userId: string } | null> };
      function f() {
        if (!factor.isEnabled('u')) return 1;
        if (factor.isLocked('u')) return 2;
        return factor.readChallenge('t') ?? 3;
      }`);
    expect(found.map((x) => x.kind).sort()).toEqual(['condition', 'condition', 'nullish']);
  });

  it('ловит пропущенный await у проверок ключей доступа (B859)', () => {
    const found = scan(`
      declare const keys: { takeChallenge(t: string): Promise<{ userId: string } | null>; recordUse(i: string): Promise<boolean>; findByCredentialId(c: string): Promise<{ id: string } | null> };
      function f() {
        if (!keys.recordUse('k')) return 1;
        const a = keys.findByCredentialId('c') ?? 2;
        return [a, keys.takeChallenge('t') === null];
      }`);
    expect(found.map((x) => x.kind).sort()).toEqual(['condition', 'nullish', 'nullish']);
  });

  it('ловит пропущенный await у админ-доступа (B859)', () => {
    const found = scan(`
      declare const auth: { assignCandidateToPartner(a: string): Promise<boolean>; removeCandidateFromPartner(a: string): Promise<boolean>; setAdminPermission(a: string): Promise<{ role: string } | null> };
      function f() {
        if (auth.assignCandidateToPartner('p')) return 1;
        if (!auth.removeCandidateFromPartner('p')) return 2;
        return auth.setAdminPermission('p') ?? 3;
      }`);
    expect(found.map((x) => x.kind).sort()).toEqual(['condition', 'condition', 'nullish']);
  });

  it('ловит пропущенный await у управления пользователями (B859)', () => {
    const found = scan(`
      declare const auth: { setUserBlocked(a: string): Promise<{ id: string } | null>; deleteUserByAdmin(a: string): Promise<boolean>; listAudit(): Promise<{ total: number } | null> };
      function f() {
        if (auth.deleteUserByAdmin('u')) return 1;
        const a = auth.setUserBlocked('u') ?? 2;
        return [a, auth.listAudit() === null];
      }`);
    expect(found.map((x) => x.kind).sort()).toEqual(['condition', 'nullish', 'nullish']);
  });

  it('не трогает код, где await есть', () => {
    const found = scan(`${prelude}
      async function f() {
        if (!(await requireAdmin())) return;
        const a = (await requireAdmin()) === null;
        return [a, [1].every(() => true)];
      }`);
    expect(found).toEqual([]);
  });
});
