import { describe, expect, it } from 'vitest';
import { goalChosenTip, goalCopy, GOAL_OPTIONS, stepTag, wageTip, lastYear } from './growthModel';

describe('growthModel', () => {
  it('names the four goals in the order of the screen', () => {
    expect(GOAL_OPTIONS.map(([, label]) => label)).toEqual([
      'Повышение в должности',
      'Прибавка в той же роли',
      'Другая роль внутри компании',
      'Пока остаюсь как есть',
    ]);
  });

  it('builds title, action and side heading by goal', () => {
    expect(goalCopy('promotion', 'Вектор Банк')).toEqual({
      title: 'Повышение в компании «Вектор Банк»',
      action: 'Подготовить разговор',
      side: 'Аргументы к разговору о повышении',
    });
    expect(goalCopy('stay', 'Вектор Банк')).toEqual({
      title: 'Остаюсь в компании «Вектор Банк»',
      action: null,
      side: 'Ваши результаты за год',
    });
  });

  it('dates the goal and the wage sample', () => {
    expect(goalChosenTip('2026-01-12T09:00:00.000Z')).toBe('Цель выбрана 12 января.');
    expect(wageTip(31)).toBe('31 вакансия с указанной зарплатой.');
    expect(wageTip(5)).toBe('5 вакансий с указанной зарплатой.');
  });

  it('maps step state to the tag', () => {
    expect(stepTag('done')).toEqual({ cls: 'step done', tag: 'ok', text: 'сделано' });
    expect(stepTag('now')).toEqual({ cls: 'step now', tag: 'part', text: 'в работе' });
    expect(stepTag('next')).toEqual({ cls: 'step', tag: 'miss', text: 'не начато' });
  });
});

describe('lastYear: «Ваши результаты за год»', () => {
  const item = (date: string) => ({ date });

  it('оставляет записи за последние 12 месяцев, границу включает', () => {
    const items = ['2026-12-01', '2025-12-09', '2025-12-08', '2024-05-01'].map(item);
    const kept = lastYear(items, new Date('2026-12-09T15:00:00.000Z'));
    expect(kept.map((entry) => entry.date)).toEqual(['2026-12-01', '2025-12-09']);
  });
});
