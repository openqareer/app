import { describe, expect, it } from 'vitest';
import { isLetterFactual } from './letterTruth';

const candidate = [
  '## Руководитель разработки | Финтех Лаб | 2021 — 2024',
  '- Команда выросла с 8 до 35 человек',
  '- Сократил время релиза на 40%',
  '## Инженер | Ритейл Системс | 2014 — 2021',
  'Не работал директором',
];
const sources = {
  candidate,
  vacancy: ['Директор по разработке', 'Вектор', 'Kubernetes'],
  title: 'Директор по разработке',
  company: 'Вектор',
};
const holds = (body: string, more: object = {}) => isLetterFactual(body, { ...sources, ...more });

describe('B1012: письмо, верность которого можно подтвердить без кандидата', () => {
  it('всё из профиля: компания, должность, числа', () => {
    expect(
      holds('Здравствуйте! Откликаюсь на вакансию Директор по разработке. Работал руководителем разработки в Финтех Лаб, команда выросла с 8 до 35 человек.'),
    ).toBe(true);
  });

  it.each([
    ['число', 'Сократил время релиза на 60%.'],
    ['число прописью', 'Руководил командой из пятидесяти человек.'],
    ['составное число прописью', 'Команда — двадцать пять человек.'],
    ['должность', 'Работал директором в Финтех Лаб.'],
    ['должность сокращением', 'Был CTO в Финтех Лаб.'],
    ['работа в компании вакансии', 'Работал инженером в компании Вектор.'],
  ])('чужое не подтверждается: %s', (_what, body) => {
    expect(holds(body)).toBe(false);
  });

  it('число прописью, которое в профиле цифрой, — то же число', () => {
    expect(holds('Команда выросла до тридцати пяти человек.')).toBe(true);
  });

  it('английское письмо по русскому профилю: повышение должности не проходит', () => {
    const english = { vacancy: ['CTO', 'Vector'], title: 'CTO', company: 'Vector' };
    expect(holds('I worked as Head of Development and grew the team from 8 to 35 people.', english)).toBe(true);
    expect(holds('I worked as Director of Development.', english)).toBe(false);
    expect(holds('I am applying for the CTO role.', english)).toBe(true);
  });

  it('сверять не с чем: пустой профиль или письмо', () => {
    expect(holds('Готов обсудить.', { candidate: [] })).toBe(false);
    expect(holds(' ')).toBe(false);
  });
});
