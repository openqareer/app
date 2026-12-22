import { describe, expect, it } from 'vitest';
import { tellsAboutWork } from './profilePackageTrigger';
import { withoutProfileRecital } from './profileRecital';

describe('withoutProfileRecital', () => {
  it('убирает списки, «вставьте сами» и повтор той же мысли', () => {
    const reply = [
      'Сильнее всего звучит запуск склада за три месяца. Запуск склада за три месяца звучит сильнее всего.',
      'Для профиля:',
      '- Запустил склад за три месяца',
      '1. Обучил 8 человек',
      'Вставьте это в раздел «О себе». Сам профиль я не меняю.',
      'Правки профиля собраны ниже.',
      'Сколько заказов в день собирала смена?',
    ].join('\n');
    expect(withoutProfileRecital(reply)).toBe(
      'Сильнее всего звучит запуск склада за три месяца. Сколько заказов в день собирала смена?',
    );
  });

  it('обычный ответ не трогает, пустой заменяет одной фразой', () => {
    const fine = 'Для роли начальника склада важнее всего рост точности. Какой был оборот?';
    expect(withoutProfileRecital(fine)).toBe(fine);
    expect(withoutProfileRecital('Добавьте это в профиль.')).toBe(
      'Собираю правки профиля из вашего рассказа.',
    );
  });
});

describe('tellsAboutWork', () => {
  it('отличает рассказ и короткий факт от вопроса', () => {
    expect(tellsAboutWork('в команде было 38 человек')).toBe(true);
    expect(tellsAboutWork('Я руководил складом.')).toBe(true);
    expect(tellsAboutWork('Какие вакансии посмотреть?')).toBe(false);
    expect(tellsAboutWork('Спасибо')).toBe(false);
  });
});
