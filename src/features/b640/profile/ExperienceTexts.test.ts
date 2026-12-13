import { expect, it } from 'vitest';
import { resultsFromText } from './ExperienceTexts';

const rows = [
  { key: 'a', memoryId: 'm1', text: 'Один' },
  { key: 'b', memoryId: 'm2', text: 'Два' },
];

it('строка i сохраняет ключ и память прежней строки i', () => {
  const next = resultsFromText('Один!\nДва', rows, []);
  expect(next.results.map((row) => [row.key, row.memoryId, row.text])).toEqual([
    ['a', 'm1', 'Один!'],
    ['b', 'm2', 'Два'],
  ]);
  expect(next.removed).toEqual([]);
});

it('убранная строка уходит в removed, новая получает свой ключ без памяти', () => {
  expect(resultsFromText('Один', rows, []).removed).toEqual(['m2']);
  const added = resultsFromText('Один\nДва\nТри', rows, []).results[2];
  expect(added?.memoryId).toBeNull();
  expect(added?.text).toBe('Три');
});
