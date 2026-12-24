import { describe, expect, it } from 'vitest';
import { withoutResidence } from './letterResidence';

const cases = (rows: readonly (readonly [string, string])[]) =>
  it.each(rows)('%s', (before, after) => expect(withoutResidence(before)).toBe(after));

describe('B946: письмо не говорит, где кандидат живёт и как работает', () => {
  describe('фраза целиком уходит', () =>
    cases([
      [
        'Управлял P&L 920 млн ₽. Живу в Дубае, работаю удалённо. Готов обсудить детали.',
        'Управлял P&L 920 млн ₽. Готов обсудить детали.',
      ],
      ['Опыт 15 лет. Нахожусь в г. Дубай.', 'Опыт 15 лет.'],
      ['Опыт 15 лет. Живу в Дубае, поэтому легко работаю с Азией и Европой.', 'Опыт 15 лет.'],
      ['Опыт 15 лет. Работаю удалённо, в офисе или гибридно.', 'Опыт 15 лет.'],
      ['Опыт 15 лет. Работаю из дома и офиса.', 'Опыт 15 лет.'],
      ['Опыт 15 лет. Готов работать удалённо.', 'Опыт 15 лет.'],
      ['Опыт 15 лет. Рассматриваю удалённый формат.', 'Опыт 15 лет.'],
      ['Опыт 15 лет. Работаю в Дубае.', 'Опыт 15 лет.'],
      ['I led IT. I live in Dubai and work remotely. Happy to talk.', 'I led IT. Happy to talk.'],
      ['I led IT. I am currently based in Dubai, UAE. Happy to talk.', 'I led IT. Happy to talk.'],
      ["I led IT. I'm open to remote or hybrid work.", 'I led IT.'],
      ['I led IT. I live in Dubai, working with teams in Asia.', 'I led IT.'],
      ['I led IT. I have the right to work in the UAE.', 'I led IT.'],
    ]));

  describe('остальная часть фразы остаётся', () =>
    cases([
      ['Живу в Дубае и руковожу командой из 250 человек.', 'Руковожу командой из 250 человек.'],
      [
        'Я операционный директор, живу в Дубае, 15 лет управляю P&L.',
        'Я операционный директор, 15 лет управляю P&L.',
      ],
      ['15 лет руковожу ИТ и живу в Дубае.', '15 лет руковожу ИТ.'],
      ['I am based in Dubai and lead a team of 250.', 'I lead a team of 250.'],
      ['Based in Dubai, I lead IT teams.', 'I lead IT teams.'],
      [
        'I am a Dubai-based executive with 15 years of P&L.',
        'I am an executive with 15 years of P&L.',
      ],
      ['I am a COO based in Dubai with 15 years of P&L.', 'I am a COO with 15 years of P&L.'],
      ['I am a COO, based in Dubai, with 15 years of P&L.', 'I am a COO, with 15 years of P&L.'],
    ]));

  it.each([
    'В Fishance в Малайзии управлял выручкой $50M.',
    'Работаю в Fishance операционным директором.',
    'Работаю в Малайзии директором Fishance.',
    'Перевёл 200 сотрудников на удалённую работу.',
    'Готов возглавить удалённую команду.',
    'Нахожусь в поиске новой роли.',
    'Открыл офис в Дубае и руковожу им.',
    'I managed a factory located in Penang.',
    'I led a team based in Kuala Lumpur.',
    'I am COO of a Dubai-based company with 250 people.',
    'I built a cloud-based platform and an AI-based assistant.',
    'I am ready to lead your remote team.',
    'I led teams working remotely across Asia.',
    'I worked in Malaysia for Fishance.',
    'Здравствуйте!\n\nОткликаюсь на вакансию «Руководитель, удалённо».\n\n\nАлексей',
  ])('опыт не трогаем: %s', (body) => expect(withoutResidence(body)).toBe(body));

  it('пустой абзац не остаётся', () => {
    expect(
      withoutResidence(
        'Здравствуйте!\n\nЖиву в Дубае, работаю удалённо.\n\nРезюме приложил.\n\nАлексей',
      ),
    ).toBe('Здравствуйте!\n\nРезюме приложил.\n\nАлексей');
  });

  it('повторная очистка ничего не меняет', () => {
    const once = withoutResidence('Я операционный директор, живу в Дубае, 15 лет управляю P&L.');
    expect(withoutResidence(once)).toBe(once);
  });
});
