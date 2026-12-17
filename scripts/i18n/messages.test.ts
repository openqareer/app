import { describe, expect, it } from 'vitest';
import { catalogProblems as problemsOf, placeholders, pluralProblems } from './catalogProblems.mjs';
import { messagesIn } from './messages.mjs';

const IMPORT = "import { t } from '../../shared/i18n/t';\n";
const messages = (code: string, file = 'src/a.tsx') =>
  messagesIn(file, IMPORT + code).map((message) => ({ ...message, file }));
const catalogProblems = (items: ReturnType<typeof messages>, catalog: object) =>
  problemsOf(items, catalog, 'en');

describe('B845: извлечение сообщений', () => {
  it('читает строку и пару «ключ — текст» вместе с местом', () => {
    expect(
      messages(
        "const A = t('Тема');\nfunction b() { return t({ id: 'apply.verb', message: 'Откликнуться' }); }",
      ),
    ).toEqual([
      { id: 'Тема', message: 'Тема', line: 2, column: 10, moduleLevel: true, file: 'src/a.tsx' },
      {
        id: 'apply.verb',
        message: 'Откликнуться',
        line: 3,
        column: 22,
        moduleLevel: false,
        file: 'src/a.tsx',
      },
    ]);
  });

  it('чужую функцию t не трогает, переименованную — находит', () => {
    expect(messagesIn('a.ts', "const t = (x) => x; t('Тема');")).toEqual([]);
    expect(messagesIn('a.ts', "import { t as tr } from '@/i18n/t'; tr('Тема');")).toHaveLength(1);
  });

  it('отклоняет текст, который нельзя прочитать из кода', () => {
    expect(() => messages('t(label);')).toThrow(/src\/a\.tsx:2/u);
    expect(() => messages('t(`Счёт ${n}`);')).toThrow(/без подстановок/u);
  });
});

describe('B845: проверка словаря', () => {
  it('находит подстановки внутри форм числа', () => {
    expect(placeholders('{count, plural, one {# вакансия в {city}} other {# вакансий}}')).toEqual([
      'city',
      'count',
    ]);
    expect(placeholders('Тема')).toEqual([]);
  });

  it('полный словарь проходит', () => {
    expect(
      catalogProblems(messages("t('Привет, {name}');"), {
        'Привет, {name}': { translation: 'Hi, {name}' },
      }),
    ).toEqual([]);
  });

  it.each([
    ["t('Тема');", {}, /нет в словаре/u],
    ["t('Тема');", { Тема: { translation: '' } }, /без перевода/u],
    [
      "t('Привет, {name}');",
      { 'Привет, {name}': { translation: 'Hi, {nmae}' } },
      /подстановки \[nmae\] вместо \[name\]/u,
    ],
    ['', { Тема: { translation: 'Theme' } }, /не в коде/u],
    [
      "t({ id: 'a', message: 'Один' }); t({ id: 'a', message: 'Два' });",
      { a: { translation: 'One' } },
      /два разных/u,
    ],
  ])('%s со словарём %j', (code, catalog, problem) => {
    expect(catalogProblems(messages(code), catalog).join('\n')).toMatch(problem);
  });

  it('t() на уровне модуля запрещён там, где язык известен только в запросе', () => {
    const catalog = { Тема: { translation: 'Theme' } };
    expect(catalogProblems(messages("const A = t('Тема');", 'server/a.ts'), catalog)).toHaveLength(
      1,
    );
    expect(catalogProblems(messages("const A = t('Тема');", 'src/a.ts'), catalog)).toEqual([]);
  });

  it.each([
    ['de', '{n, plural, one {# Stelle} other {# Stellen}}', []],
    ['de', '{n, plural, one {# Stelle} few {# Stellen} other {# Stellen}}', [/лишние формы few/u]],
    ['pt-BR', '{n, plural, =0 {nenhuma} one {# vaga} other {# vagas}}', []],
    ['fr', '{n, plural, one {# offre} many {# d’offres} other {# offres}}', []],
    ['es', '{n, plural, other {# ofertas}}', [/нет форм one/u]],
    ['ru', '{n, plural, one {# роль} few {# роли} other {# роли}}', [/нет форм many/u]],
  ])('формы числа — %s: %s', (language, message, expected) => {
    const problems = pluralProblems(message, language);
    expect(problems).toHaveLength(expected.length);
    expected.forEach((problem, index) => expect(problems[index]).toMatch(problem));
  });
});
