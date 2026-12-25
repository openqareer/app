import { expect, it, vi } from 'vitest';
import { createCandidate, createStore } from '../sqliteTestHarness';
import { SealedText } from '../sealedText';
import { OpenedStatements } from './openedStatements';

const row = (id: string, cipher: string) => ({ id, statement_cipher: cipher });

it('B955: расшифровывается только новый или изменившийся факт', () => {
  const statements = new OpenedStatements();
  const open = vi.fn((item: { statement_cipher: string }) => item.statement_cipher.toUpperCase());
  expect(statements.read('c', [row('1', 'a'), row('2', 'b')], open)).toEqual(['A', 'B']);
  expect(statements.read('c', [row('1', 'a'), row('2', 'x'), row('3', 'c')], open)).toEqual(['A', 'X', 'C']);
  expect(open).toHaveBeenCalledTimes(4);
  // У другого кандидата свой шифр: чужой текст ему не отдаётся.
  statements.read('other', [row('1', 'a')], open);
  expect(open).toHaveBeenCalledTimes(5);
});

it('удалённый факт и удалённый кандидат в памяти не остаются', () => {
  const statements = new OpenedStatements();
  const open = vi.fn(() => 'текст');
  statements.read('c', [row('1', 'a')], open);
  statements.read('c', [], open);
  statements.read('c', [row('1', 'a')], open);
  expect(open).toHaveBeenCalledTimes(2);
  statements.forget('c');
  statements.read('c', [row('1', 'a')], open);
  expect(open).toHaveBeenCalledTimes(3);
});

it('держит последних восьмерых', () => {
  const statements = new OpenedStatements();
  const open = vi.fn(() => 'текст');
  for (let index = 0; index < 9; index += 1) statements.read(`c${index}`, [row('1', 'a')], open);
  statements.read('c8', [row('1', 'a')], open);
  expect(open).toHaveBeenCalledTimes(9);
  statements.read('c0', [row('1', 'a')], open);
  expect(open).toHaveBeenCalledTimes(10);
});

it('после записи профиль читается заново, а прежние факты не расшифровываются; удаление кандидата их забывает', () => {
  const store = createStore();
  const candidate = createCandidate(store);
  const add = (memoryId: string, statement: string) =>
    store.importResumeEvidence(candidate.id, {
      sourceLabel: 'synthetic',
      entries: [{ memoryId, domain: 'outcome', statement }],
    } as never);
  add('import:test:one', 'Сократила сроки поставки на 30%.');
  store.getSnapshot(candidate.id);
  add('import:test:two', 'Открыла три склада.');
  const open = vi.spyOn(SealedText.prototype, 'open');
  const forget = vi.spyOn(OpenedStatements.prototype, 'forget');
  try {
    const { memory } = store.getSnapshot(candidate.id);
    expect(memory.map(({ statement }) => statement)).toEqual(
      expect.arrayContaining(['Сократила сроки поставки на 30%.', 'Открыла три склада.']),
    );
    const opened = open.mock.results.map(({ value }) => value as string);
    expect(opened).not.toContain('Сократила сроки поставки на 30%.');
    store.deleteCandidate(candidate.id);
    expect(forget).toHaveBeenCalledWith(candidate.id);
  } finally {
    open.mockRestore();
    forget.mockRestore();
  }
});
