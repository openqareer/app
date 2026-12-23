import { describe, expect, it } from 'vitest';
import { packageHistoryLines } from './packageHistory';

describe('packageHistoryLines', () => {
  it('сводит пакет по разделам и местам работы, как в макете', () => {
    const result = (text: string) => ({ kind: 'result', group: 'Финтех Лаб', text }) as const;
    expect(
      packageHistoryLines([
        { kind: 'about', group: '', text: 'Руководитель разработки.' },
        result('Раз'),
        result('Два'),
        result('Три'),
        { kind: 'teamSize', group: 'Сфера Платежи', text: '18' },
        { kind: 'project', group: 'Сервис сверки', text: 'Обрабатывает операции' },
        { kind: 'skill', group: '', text: 'Найм' },
        { kind: 'skill', group: '', text: 'Автотесты' },
      ]),
    ).toEqual([
      { title: 'О себе', text: 'новый текст' },
      { title: 'Финтех Лаб', text: '3\u00a0результата' },
      { title: 'Сфера Платежи', text: 'команда 18\u00a0человек' },
      { title: 'Проекты', text: 'Сервис сверки' },
      { title: 'Навыки', text: 'Найм, Автотесты' },
    ]);
  });

  it('новое место и снятая строка стоят одной строкой этого места', () => {
    expect(
      packageHistoryLines([
        { kind: 'place', group: 'Клиника', text: 'Медсестра · Клиника' },
        { kind: 'result', group: 'Клиника', text: 'Раз' },
        { kind: 'remove', group: 'Клиника', text: 'Старое' },
      ]),
    ).toEqual([{ title: 'Клиника', text: 'новое место, 1\u00a0результат, убрана 1\u00a0запись' }]);
  });
});
