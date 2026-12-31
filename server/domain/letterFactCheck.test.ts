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
    expect(profile[0]?.text).toContain('4.0 years)');
    expect(profile.at(-1)?.text).toBe('Total length of all work: 6.0 years');
  });

  it('последнее место отмечает сервер, одновременных нынешних может быть два', () => {
    const { profile } = input('Здравствуйте.');
    expect(profile[0]?.text).toMatch(/\(latest job, 4\.0 years\)$/u);
    expect(profile[3]?.text).toMatch(/\(earlier job, 2\.0 years\)$/u);
    const both = letterFactInput('## CIO · Acme · 2020-01 — now\n## Founder · Own · 2025-01 — now', 'Hello.', { now: NOW });
    expect(both.profile.filter(({ text }) => text.includes('latest job'))).toHaveLength(2);
  });

  it('имя кандидата в модель не уходит', () => {
    const { letter } = letterFactInput(PROFILE, 'С уважением, Иван Тестов', { candidateName: 'Иван Тестов' });
    expect(JSON.stringify(letter)).not.toContain('Тестов');
  });

  it('подтверждённые утверждения проходят, разница двух чисел профиля тоже', () => {
    const letter = 'Сократил срок поставки на 15 минут, с 42 до 27.';
    expect(verdict(letter, [{ text: 'Сократил срок поставки на 15 минут, с 42 до 27', lines: [2], ok: true }])).toEqual({ kind: 'true' });
  });

  it.each([
    ['six years in projects, three of them at the plant', 'three of them at the plant', 'true'],
    ['six years in projects, five of them at the plant', 'five of them at the plant', 'missing'],
    ['шесть лет в проектах, из них три на заводе', 'из них три на заводе', 'true'],
    ['шесть лет в проектах, из них пять на заводе', 'из них пять на заводе', 'missing'],
  ])('часть стажа — тоже срок: %s', (letter, part, kind) => {
    const whole = letter.split(',')[0]!;
    expect(verdict(letter, [{ text: whole, lines: [6], ok: true }, { text: part, lines: [1], ok: true }]).kind).toBe(kind);
  });

  it.each([
    ['Я был директором Газпрома.', []],
    ['Я был директором Газпрома.', [{ text: 'Я', lines: [1], ok: true }]],
    ['Я был коммерческим директором.', []],
    ['I built the sales team.', []],
    ['I was the head of logistics.', []],
    ['В команде сорок человек.', []],
  ] as const)('работа, о которой модель промолчала, не подтверждена: %s', (letter, claims) => {
    expect(verdict(letter, claims)).toEqual({ kind: 'missing', phrases: [letter] });
  });

  it.each(['Буду рад обсудить задачи.', 'My resume is attached.', 'Вы ищете руководителя проектов.', 'I would be glad to work with you.', 'I would start by listening to your ten largest accounts.'])('не о работе кандидата: %s', (letter) => {
    expect(verdict(letter, [])).toEqual({ kind: 'true' });
  });

  it('общий стаж не подтверждает срок в одной компании', () => {
    const claim = { text: 'Шесть лет на Северном заводе', ok: true };
    expect(verdict('Шесть лет на Северном заводе.', [{ ...claim, lines: [1, 6] }]).kind).toBe('missing');
    expect(verdict('Шесть лет в проектах.', [{ text: 'Шесть лет в проектах', lines: [6], ok: true }]).kind).toBe('true');
  });

  it('место без срока общим стажем не подтверждается, отрасль за компанию не принимается', () => {
    const own = letterFactInput('## Аналитик | Альфа | 2015\n## Аналитик | Банк ВТБ | 2018-01 — 2020-12\n## Аналитик | Сбер | 2010-01 — 2017-12', 'Текст.', { now: NOW });
    const said = (text: string, lines: number[]) => letterFactVerdict(answer([{ text, lines, ok: true }]), { ...own, letter: [{ n: 1, text }] }).kind;
    expect(said('Двадцать лет в Альфе', [1])).toBe('missing');
    expect(said('10 лет в банковской сфере', [2, 3])).toBe('true');
  });

  it('заместитель директора — не директор', () => {
    const own = letterFactInput('Финансовый директор\n## Заместитель финансового директора | Завод | 2020-01 — now', 'Работаю финансовым директором.', { now: NOW });
    const said = (text: string) => letterFactVerdict(answer([{ text, lines: [2], ok: true }]), { ...own, letter: [{ n: 1, text }] }).kind;
    expect(said('Работаю финансовым директором')).toBe('missing');
    expect(said('Работаю заместителем финансового директора')).toBe('true');
    expect(said('Подчиняюсь финансовому директору')).toBe('true');
    expect(said('Готовлю отчёты для совета директоров')).toBe('true');
    expect(said('Подчиняются 6 руководителей')).toBe('missing');
    expect(said('Подчиняются руководители цехов')).toBe('true');
    expect(said('Reported to the finance director')).toBe('true');
    expect(said('I am the Finance Director')).toBe('missing');
    expect(said('I work as CFO')).toBe('missing');
    expect(said('I work as Deputy CFO')).toBe('true');
    expect(said('Генеральный директор поручил мне бюджетирование')).toBe('true');
    expect(said('Работала вместе с финансовым директором')).toBe('true');
    expect(said('I supported the CFO with budgeting')).toBe('true');
    expect(said('Я — финансовый директор завода')).toBe('missing');
  });

  it('одна должность без «я» сверяется по всему предложению', () => {
    const said = (sentence: string, text: string) => {
      const own = letterFactInput('## Заместитель финансового директора | Завод | 2020-01 — now', sentence, { now: NOW });
      return letterFactVerdict(answer([{ text, lines: [1], ok: true }]), own).kind;
    };
    expect(said('I was CFO at the plant.', 'CFO at the plant')).toBe('missing');
    expect(said('Работаю финансовым директором завода.', 'финансовым директором завода')).toBe('missing');
    expect(said('I supported the CFO at the plant.', 'the CFO at the plant')).toBe('true');
  });

  it.each([
    ['Заместитель директора', 'С января работал директором по продажам', 'missing'],
    ['Заместитель директора', 'С апреля являюсь директором', 'missing'],
    ['Заместитель директора', 'Директор по продажам в Acme с 2020 года', 'missing'],
    ['Заместитель директора', 'Я уже 4 года директор', 'missing'],
    ['Заместитель директора', 'Я, как директор, отвечаю за продажи', 'missing'],
    ['Deputy Sales Director', 'I have been Sales Director', 'missing'],
    ['Deputy Sales Director', 'I held the Sales Director role', 'missing'],
    ['Deputy Sales Director', 'Sales Director at Acme since 2020', 'missing'],
    ['Заместитель генерального и финансового директора', 'Работал финансовым директором', 'missing'],
    ['Assistant to the CEO & CFO', 'I was CFO', 'missing'],
    ['Deputy CFO', 'Worked for Acme as CFO', 'missing'],
    ['Заместитель директора', 'Был директором по продажам в Acme', 'missing'],
    ['Заместитель директора', 'Я был директором и поставил процессы продаж', 'missing'],
    ['Deputy Sales Director', 'As Sales Director I approved all discounts', 'missing'],
    ['Deputy Sales Director', 'I was promoted to Sales Director', 'missing'],
    ['Deputy Sales Director', 'I held the position of Sales Director', 'missing'],
    ['Deputy Sales Director', "I reported to Acme's Sales Director", 'true'],
    ['Заместитель директора', 'Директор по продажам отметил мой результат', 'true'],
    ['Заместитель директора', 'Работал вместе с финансовым директором', 'true'],
    ['Deputy CFO', 'As the CFO requested, I built the model', 'true'],
    ['Заместитель директора', 'Моим заказчиком был директор завода', 'true'],
    ['Заместитель директора', 'Работал под руководством директора', 'true'],
  ])('должность «%s», фраза «%s»: %s', (title, text, kind) => {
    const own = letterFactInput(`## ${title} | Завод | 2020-01 — now`, text, { now: NOW });
    expect(letterFactVerdict(answer([{ text, lines: [1], ok: true }]), own).kind).toBe(kind);
  });

  it('двойная должность читается по частям, «замдиректора» — заместитель', () => {
    const said = (title: string, text: string) => {
      const own = letterFactInput(`## ${title} | Завод | 2020-01 — now`, text, { now: NOW });
      return letterFactVerdict(answer([{ text, lines: [1], ok: true }]), own).kind;
    };
    expect(said('Заместитель директора, руководитель проектного офиса', 'Работаю руководителем проектного офиса')).toBe('true');
    expect(said('Deputy CEO and Head of Strategy', 'I was Head of Strategy')).toBe('true');
    expect(said('Замдиректора по продажам', 'Работаю директором по продажам')).toBe('missing');
    expect(said('Зам директора', 'Работаю директором')).toBe('missing');
    expect(said('Coordinator', 'I was a director there')).toBe('true');
  });

  it('число профиля словами проходит', () => {
    expect(verdict('Руководил командой двенадцати человек.', [{ text: 'командой двенадцати человек', lines: [3], ok: true }])).toEqual({ kind: 'true' });
  });

  it.each([
    'Six years in projects, a team of 12, 5 of them engineers',
    'Шесть лет в проектах, команда 12 человек, из них 5 инженеров',
  ])('часть команды — не годы: %s', (letter) => {
    expect(verdict(letter, [{ text: letter, lines: [1, 3, 6], ok: true }]).kind).toBe('missing');
  });

  it('«USD20M» — число', () => {
    expect(verdict('Привлёк USD20M.', [{ text: 'Привлёк USD20M', lines: [1], ok: true }]).kind).toBe('missing');
  });

  it('«B2B» — слово, а не число', () => {
    expect(verdict('Работал инженером в B2B.', [{ text: 'инженером в B2B', lines: [4], ok: true }])).toEqual({ kind: 'true' });
  });

  it.each<[string, string, Claim]>([
    ['модель не подтвердила', 'Работал директором завода.', { text: 'директором завода', lines: [1], ok: false }],
    ['строки не названы', 'Руководил проектами.', { text: 'Руководил проектами', lines: [], ok: true }],
    ['названа несуществующая строка', 'Руководил проектами.', { text: 'Руководил проектами', lines: [99], ok: true }],
    ['числа в строке нет', 'Руководил командой 40 человек.', { text: 'командой 40 человек', lines: [3], ok: true }],
    ['числа словами в строке нет', 'Руководил командой сорока человек.', { text: 'командой сорока человек', lines: [3], ok: true }],
    ['маленькое число перед мерой', 'Сократил срок на четыре минуты.', { text: 'Сократил срок на четыре минуты', lines: [2], ok: true }],
    ['сумма словами', 'Экономия двух миллиардов рублей.', { text: 'Экономия двух миллиардов рублей', lines: [2], ok: true }],
    ['стаж длиннее дат цифрами', 'Руковожу проектами 10 лет.', { text: 'проектами 10 лет', lines: [1], ok: true }],
    ['стаж длиннее дат словами', 'Руковожу проектами десять лет.', { text: 'проектами десять лет', lines: [1], ok: true }],
  ])('не подтверждено: %s', (_name, letter, claim) => {
    expect(verdict(letter, [claim])).toEqual({ kind: 'missing', phrases: [claim.text] });
  });

  it('число, о котором модель промолчала, не подтверждено', () => {
    expect(verdict('Сэкономил 300 млн рублей.', [])).toEqual({ kind: 'missing', phrases: ['Сэкономил 300 млн рублей.'] });
  });

  it('стаж словами, о котором модель промолчала, не подтверждён', () => {
    const letter = 'Более двадцати лет я руковожу проектами.';
    expect(verdict(letter, [{ text: 'я руковожу проектами', lines: [1], ok: true }])).toEqual({ kind: 'missing', phrases: [letter] });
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

describe('B1012: что из письма не уходит модели', () => {
  const sent = (letter: string) => letterFactInput('Инженер', letter, { candidateName: 'Марина Соколова' }).letter.map(({ text }) => text);

  it.each(['Марина Соколова', 'Marina Sokolova'])('подпись «%s» и контакты', (name) => {
    expect(sent(`Вела проект.\nПочта m@example.com, телефон +7 900 123-45-67.\n\n${name}`)).toEqual(['Вела проект.', 'Почта  , телефон  .']);
  });

  it('подпись, под которой стоит телефон', () => {
    expect(sent('Вела проект.\n\nMarina Sokolova\n+7 900 123-45-67')).toEqual(['Вела проект.']);
  });

  it('последняя строка с должностью и крупные суммы остаются', () => {
    expect(sent('Бюджет 420 000 000 рублей.\nCommercial Director')).toEqual(['Бюджет 420 000 000 рублей.', 'Commercial Director']);
  });
});
