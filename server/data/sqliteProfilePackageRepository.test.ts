import { randomBytes } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from 'vitest';
import { packageLineView, type PackageContent } from '../domain/profilePackage';
import { SealedText } from './sealedText';
import { SqliteProfilePackageRepository } from './sqliteProfilePackageRepository';

/** Содержимое, которое пишет следующий выпуск (#2335): собрано его кодом. */
const NEXT_RELEASE = { applied: {"lines": [{"id": "l1", "kind": "place", "group": "Склад Юг", "text": "Бригадир · Склад Юг", "fields": {"title": "Бригадир", "employer": "Склад Юг", "startDate": "2021", "current": true}, "sourceFactIds": [], "source": ["7e335b17f5c7"]}, {"id": "l2", "kind": "result", "group": "Склад Юг", "text": "Участвовал в переходе на адреса.", "dependsOn": "l1", "experienceId": "l1", "sourceFactIds": [], "source": ["18117e99fd38"], "original": "Сократил ошибки сборки на 40 %."}], "droppedFactIds": [], "messageIds": ["m1"], "keptFactIds": [], "pastLines": [{"id": "l3", "kind": "skill", "group": "", "text": "Адресное хранение", "sourceFactIds": [], "source": ["40b66e8c60e0"], "kept": {"off": true}}]}, proposed: {"lines": [{"id": "l1", "kind": "place", "group": "Склад Юг", "text": "Бригадир · Склад Юг", "fields": {"title": "Бригадир", "employer": "Склад Юг", "startDate": "2021", "current": true}, "sourceFactIds": [], "source": ["7e335b17f5c7"], "continues": ["p2:l1"]}, {"id": "l2", "kind": "result", "group": "Склад Юг", "text": "Сократил ошибки сборки на 40 %.", "dependsOn": "l1", "experienceId": "l1", "sourceFactIds": [], "source": ["18117e99fd38"], "continues": ["p2:l2"], "kept": {"text": "Участвовал в переходе на адреса."}}], "droppedFactIds": [], "messageIds": ["m1", "m2", "m3"], "pastLines": [{"id": "l3", "kind": "skill", "group": "", "text": "Адресное хранение", "sourceFactIds": [], "source": ["40b66e8c60e0"], "continues": ["p2:l3"], "kept": {"off": true}}]} };

const PLAIN: PackageContent = {
  lines: [{ id: 'l1', kind: 'skill', group: '', text: 'Учёт товара', sourceFactIds: [] }],
  droppedFactIds: [],
  messageIds: ['m1'],
};

let database: DatabaseSync;
let sealed: SealedText;
let packages: SqliteProfilePackageRepository;
let warn: MockInstance<typeof console.warn>;

beforeEach(() => {
  database = new DatabaseSync(':memory:');
  database.exec("CREATE TABLE candidates (id TEXT PRIMARY KEY); INSERT INTO candidates VALUES ('c1');");
  sealed = new SealedText(randomBytes(32));
  packages = new SqliteProfilePackageRepository(database, sealed);
  warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => {
  database.close();
  vi.restoreAllMocks();
});

function add(id: string, messageId: string): void {
  packages.start('c1', id, messageId, { messageIds: [messageId] });
  packages.update('c1', id, 'preparing', { status: 'proposed', content: PLAIN });
}

const put = (id: string, part: 'content' | 'applied', text: string) =>
  database
    .prepare(`UPDATE profile_packages SET ${part}_cipher = ? WHERE id = ?`)
    .run(sealed.seal(text, `candidate:c1:profile-package:${id}:${part}`), id);

describe('чтение пакетов другого выпуска', () => {
  it('незнакомые поля сверху, в строке и в её полях отбрасываются', () => {
    add('p1', 'm1');
    const [line] = PLAIN.lines;
    const next = { ...line, later: [1], fields: { title: 'Кладовщик', later: 'да' } };
    put('p1', 'content', JSON.stringify({ ...PLAIN, later: {}, lines: [next] }));
    put(
      'p1',
      'applied',
      JSON.stringify({
        ...{ changeId: 'h1', undo: { changes: [], aboutLink: {} }, created: [], removedFacts: [] },
        ...{ count: 1, later: true },
      }),
    );
    const read = packages.get('c1', 'p1')!;
    expect(read.content).toEqual({
      ...PLAIN,
      lines: [{ ...line, fields: { title: 'Кладовщик' } }],
    });
    expect(read.applied).toMatchObject({ changeId: 'h1', count: 1 });
    expect(read.applied).not.toHaveProperty('later');
    expect(warn).not.toHaveBeenCalled();
  });

  it.each(['applied', 'proposed'] as const)('пакет следующего выпуска читается: %s', (kind) => {
    add('p1', 'm1');
    const content = NEXT_RELEASE[kind];
    put('p1', 'content', JSON.stringify(content));
    const [read] = packages.list('c1');
    expect(read!.content.messageIds).toEqual(content.messageIds);
    expect(read!.content.lines.map(packageLineView)).toMatchObject(
      content.lines.map(({ id, kind: section, group, text }) => ({ id, kind: section, group, text })),
    );
    // Прочитанное снова записывается: решение по такому пакету принять можно.
    expect(packages.update('c1', 'p1', 'proposed', { status: 'dismissed' })).toBe(true);
    expect(packages.get('c1', 'p1')!.status).toBe('dismissed');
  });

  it('незнакомое поле решения и строк, отложенных из прежних пакетов, тоже отбрасывается', () => {
    add('p1', 'm1');
    const line = { ...PLAIN.lines[0]!, kept: { off: true } };
    const next = { ...line, later: 1, kept: { off: true, later: 1 } };
    const lists = { lines: [next], excludedLines: [next], pastLines: [next] };
    put('p1', 'content', JSON.stringify({ ...PLAIN, ...lists }));
    expect(packages.get('c1', 'p1')!.content).toEqual({
      ...PLAIN,
      ...{ lines: [line], excludedLines: [line], pastLines: [line] },
    });
    expect(warn).not.toHaveBeenCalled();
  });

  it('запись остаётся строгой', () => {
    add('p1', 'm1');
    const content = { ...PLAIN, later: 1 } as PackageContent;
    expect(() => packages.update('c1', 'p1', 'proposed', { status: 'proposed', content })).toThrow();
  });

  it.each([
    ['не та форма', JSON.stringify({ ...PLAIN, lines: 'секретные слова' }), 'invalid_type:lines'],
    ['не JSON', 'секретные слова', 'SyntaxError'],
  ])('%s: пакета как будто нет, соседний цел, в журнале нет текста', (_name, broken, reason) => {
    add('p1', 'm1');
    add('p2', 'm2');
    put('p1', 'content', broken);
    expect(packages.list('c1').map(({ id }) => id)).toEqual(['p2']);
    expect(packages.get('c1', 'p1')).toBeNull();
    expect(packages.update('c1', 'p1', 'proposed', { status: 'dismissed' })).toBe(false);
    // Реплика уже занята: повтор хода не падает и строку не затирает.
    expect(packages.start('c1', 'p3', 'm1', { messageIds: ['m1'] })).toBe(false);
    expect(warn.mock.calls.map(([text]) => JSON.parse(String(text)))).toEqual([
      { event: 'profile-package-unreadable', packageId: 'p1', reason },
    ]);
  });

  it('шифр от другого ключа тоже не закрывает беседу', () => {
    add('p1', 'm1');
    add('p2', 'm2');
    database.prepare("UPDATE profile_packages SET content_cipher = 'сломано' WHERE id = 'p1'").run();
    expect(packages.list('c1').map(({ id }) => id)).toEqual(['p2']);
  });
});
