import { beforeAll, describe, expect, it } from 'vitest';
import Fastify from 'fastify';
import { footprintText } from '../domain/footprintText';
import { profileHistoryText } from '../domain/profileHistoryText';
import { inLanguage, registerRequestLanguage } from './requestLanguage';

const english = (read: () => string): string => inLanguage('en', read);

describe('B845: записанный по-русски текст на языке читателя', () => {
  beforeAll(() => registerRequestLanguage(Fastify()));

  it('по-русски текст не трогает', () => {
    expect(inLanguage('ru', () => footprintText('Канал YouTube @anna'))).toBe(
      'Канал YouTube @anna',
    );
  });

  it('узнаёт фразу и возвращает в неё имена как были', () => {
    expect(english(() => footprintText('Канал YouTube @anna'))).toBe('YouTube channel @anna');
    expect(english(() => footprintText('Разрыв в стаже: Норд Строй -> Сфера Софт'))).toBe(
      'Career break: Норд Строй -> Сфера Софт',
    );
  });

  it('переводит вид ключа и риск внутри фразы', () => {
    expect(
      english(() =>
        footprintText(
          'В репозитории «shop» найден токен GitHub в .npmrc, строка 4. Риск: критический.',
        ),
      ),
    ).toBe('In the shop repository: GitHub token in .npmrc, line 4. Risk: critical.');
  });

  it('разбирает историю правок файла по частям', () => {
    const text =
      'В файле содержится история правок (редактор: «Анна», ревизия: 4, изменён: 2026-01-02). Рекрутёр сможет проследить процесс подготовки документа. Риск: средний.';
    expect(english(() => footprintText(text))).toContain(
      '(editor: Анна, revision: 4, modified: 2026-01-02)',
    );
  });

  it('незнакомый текст и слова человека оставляет', () => {
    expect(english(() => footprintText('Анна Петрова — директор'))).toBe('Анна Петрова — директор');
  });

  it('журнал профиля: подписи, статус и сумма', () => {
    expect(english(() => profileHistoryText('Фото профиля'))).toBe('Profile photo');
    expect(english(() => profileHistoryText('300 000 ₽'))).toBe('₽300,000');
    expect(english(() => profileHistoryText('5 000 USD'))).toBe('$5,000');
    expect(inLanguage('ru', () => profileHistoryText('5 000 USD'))).toMatch(/^\$5\s000$/u);
    expect(inLanguage('ru', () => profileHistoryText('300 000 ₽'))).toBe('300 000 ₽');
    expect(english(() => profileHistoryText('Меняю профессию: аналитик'))).toMatch(/: аналитик$/);
    expect(english(() => profileHistoryText('Меняю профессию: аналитик'))).not.toMatch(/Меняю/);
  });
});
