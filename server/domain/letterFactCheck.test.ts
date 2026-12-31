import { describe, expect, it } from 'vitest';
import {
  isLetterConfirmed,
  letterFactInput,
  letterFactMark,
  letterFactVerdict,
  letterTextHash,
  letterWithoutFacts,
} from './letterFactCheck';

const PROFILE = [
  '## Руководитель проектов · Северный завод · 2019-01 — 2022-12',
  'Сократил срок поставки с 42 до 27 минут',
  'Команда 12 человек',
  '## Инженер · Южный завод · 2017-01 — 2018-12',
  'Участвовал во внедрении 1С:ERP',
].join('\n');
const NOW = new Date('2026-12-31T00:00:00Z');
type Claim = { readonly text: string; readonly lines: readonly number[]; readonly ok: boolean };

const input = (letter: string) => letterFactInput(PROFILE, letter, { now: NOW });
const answer = (...claims: readonly (readonly Claim[])[]) =>
  JSON.stringify({ sentences: claims.map((one, index) => ({ n: index + 1, claims: one })) });
const verdict = (letter: string, ...claims: readonly (readonly Claim[])[]) =>
  letterFactVerdict(answer(...claims), input(letter));

describe('B1012: сверка письма с профилем', () => {
  it('сроки мест и всей работы считает сервер', () => {
    const { profile } = input('Здравствуйте.');
    expect(profile[0]?.text).toContain('(4.0 years)');
    expect(profile.at(-1)?.text).toBe('Total length of all work: 6.0 years');
  });

  it('имя кандидата в модель не уходит', () => {
    const { letter } = letterFactInput(PROFILE, 'С уважением, Иван Тестов', { candidateName: 'Иван Тестов' });
    expect(JSON.stringify(letter)).not.toContain('Тестов');
  });

  it('подтверждённые утверждения проходят, разница двух чисел профиля тоже', () => {
    const letter = 'Сократил срок поставки на 15 минут, с 42 до 27.';
    expect(verdict(letter, [{ text: 'Сократил срок поставки на 15 минут, с 42 до 27', lines: [2], ok: true }])).toEqual({ kind: 'true' });
  });

  it.each<[string, string, Claim]>([
    ['модель не подтвердила', 'Работал директором завода.', { text: 'директором завода', lines: [1], ok: false }],
    ['строки не названы', 'Руководил проектами.', { text: 'Руководил проектами', lines: [], ok: true }],
    ['названа несуществующая строка', 'Руководил проектами.', { text: 'Руководил проектами', lines: [99], ok: true }],
    ['числа в строке нет', 'Руководил командой 40 человек.', { text: 'командой 40 человек', lines: [3], ok: true }],
    ['стаж длиннее дат цифрами', 'Руковожу проектами 10 лет.', { text: 'проектами 10 лет', lines: [1], ok: true }],
    ['стаж длиннее дат словами', 'Руковожу проектами десять лет.', { text: 'проектами десять лет', lines: [1], ok: true }],
  ])('не подтверждено: %s', (_name, letter, claim) => {
    expect(verdict(letter, [claim])).toEqual({ kind: 'missing', phrases: [claim.text] });
  });

  it('число, о котором модель промолчала, не подтверждено', () => {
    expect(verdict('Сэкономил 300 млн рублей.', [])).toEqual({ kind: 'missing', phrases: ['Сэкономил 300 млн рублей.'] });
  });

  it.each([
    ['пусто', ''],
    ['не JSON', 'всё верно'],
    ['не все предложения', answer([])],
    ['утверждение не из письма', answer([{ text: 'другое', lines: [1], ok: true }], [])],
  ])('битый ответ — не подтверждено: %s', (_name, content) => {
    expect(letterFactVerdict(content, input('Здравствуйте. Руководил проектами.'))).toEqual({ kind: 'unread' });
  });

  it('итог действует только для того же текста', () => {
    const mark = letterFactMark('Письмо', { kind: 'true' });
    expect(isLetterConfirmed(' Письмо\n', mark)).toBe(true);
    expect(isLetterConfirmed('Письмо 2', mark)).toBe(false);
    expect(isLetterConfirmed('Письмо', undefined)).toBe(false);
    expect(isLetterConfirmed('Письмо', { text: letterTextHash('Письмо'), missing: null })).toBe(false);
  });

  it('фраза письма в просьбе переписать остаётся цитатой', () => {
    expect(letterWithoutFacts(['«директор» завода'])).toContain('«"директор" завода»');
  });
});
