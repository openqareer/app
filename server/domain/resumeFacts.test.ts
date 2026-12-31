import { describe, expect, it } from 'vitest';
import { resumeHolds } from './resumeFacts';
import type { ResumeDocument } from './resumeStudioTypes';

const says = (value: string, memoryId = 'role') => ({ value, memoryId, sourceMessageIds: [], reviewFlags: [] });
const place = (bullets: readonly ReturnType<typeof says>[], title = 'Инженер', id = 'p1') => ({
  id, title: says(title), employer: says('Склад Юг'), location: null, startDate: says('2021-01'), endDate: null,
  current: { ...says(''), value: true }, description: null, bullets,
});
const project = (description: string, name = 'Приёмка') => ({
  id: 'x1', name: says(name), description: says(description), employer: null, startDate: null, endDate: null,
  current: null, url: null, skills: [],
});
const resume = (parts: object): ResumeDocument =>
  ({ about: null, experience: [], projects: [], ...parts }) as unknown as ResumeDocument;
const holds = (approved: ResumeDocument, documents: readonly ResumeDocument[], unchanged: readonly string[] = []) =>
  resumeHolds(approved, { documents, unchangedFacts: new Set(unchanged) });

const LINE = says('Собрал приёмку', 'f1');

describe('B955: резюме держится на строках профиля', () => {
  it('те же строки под новыми номерами и новые строки рядом: резюме верно', () => {
    const now = resume({ about: 'Склады\nЛогистика', experience: [place([says('Новое', 'n'), says('Собрал приёмку', 'f9')], 'Инженер', 'p9')] });
    expect(holds(resume({ about: 'Склады', experience: [place([LINE])] }), [now])).toBe(true);
  });

  it('пустое поле заполнили в профиле или там нет города: резюме верно, исправленное его портит', () => {
    const filled = (url: string, city: string) =>
      resume({ experience: [{ ...place([]), location: says(city) }], projects: [{ ...project('Тест'), url: says(url) }] });
    expect(holds(resume({ experience: [place([])], projects: [project('Тест')] }), [filled('https://a.test', 'Казань')])).toBe(true);
    expect(holds(filled('https://a.test', 'Казань'), [filled('https://b.test', 'Казань')])).toBe(false);
    expect(holds(filled('https://a.test', 'Казань'), [filled('https://a.test', '')])).toBe(true);
    expect(holds(filled('https://a.test', 'Казань'), [filled('https://a.test', 'Пермь')])).toBe(false);
  });

  it('та же дата в другой записи резюме не портит, другой месяц портит', () => {
    const dated = (startDate: string) => resume({ experience: [{ ...place([]), startDate: says(startDate) }] });
    expect(holds(dated('Mar 2020'), [dated('2020-03')])).toBe(true);
    expect(holds(dated('Mar 2020'), [dated('2020-04')])).toBe(false);
    expect(holds(dated('2020'), [dated('2020-01')])).toBe(false);
  });

  it('перевод узнаётся по резюме на том же языке', () => {
    const english = resume({ about: 'Warehouses', experience: [place([says('Built intake', 'f1')], 'Engineer')] });
    const now = resume({ about: 'Склады', experience: [place([LINE])] });
    expect(holds(english, [now, english])).toBe(true);
    expect(holds(english, [now])).toBe(false);
  });

  it('пункт, переписанный под вакансию, верен, пока его факт прежний и стоит в профиле', () => {
    const approved = resume({ experience: [place([says('Наладил приёмку', 'f1')])] });
    const now = resume({ experience: [place([LINE])] });
    expect(holds(approved, [now], ['f1'])).toBe(true);
    expect(holds(approved, [now])).toBe(false);
    expect(holds(approved, [resume({ experience: [place([])] })], ['f1'])).toBe(false);
  });

  it.each([
    ['строка «О себе» убрана', { about: 'Склады' }, { about: 'Логистика' }],
    ['проект исправлен', { projects: [project('На 5 складов')] }, { projects: [project('На 3 склада')] }],
    ['проект переименован', { projects: [project('Тест')] }, { projects: [project('Тест', 'Отгрузка')] }],
    ['должность исправлена', { experience: [place([])] }, { experience: [place([], 'Аналитик')] }],
  ])('%s: резюме устарело', (_name, approved, now) => {
    expect(holds(resume(approved), [resume(approved)])).toBe(true);
    expect(holds(resume(approved), [resume(now)])).toBe(false);
  });

  describe('B953: навыки', () => {
    const skilled = (names: readonly string[], about = 'Склады') =>
      resume({ about, skills: names.map((name) => ({ id: `id-${name}`, name })) });

    it('убранный навык резюме портит, похожее имя его не заменяет', () => {
      expect(holds(skilled(['C', 'C++']), [skilled(['C++'])])).toBe(false);
      expect(holds(skilled(['C++']), [skilled(['C#', 'C'])])).toBe(false);
      expect(holds(skilled(['Excel']), [resume({ about: 'Склады' })])).toBe(false);
    });

    it('новый навык, порядок, регистр и пробелы его не портят', () => {
      expect(holds(skilled(['SAP MM', 'Закупки']), [skilled(['закупки', 'Новый', ' sap  mm '])])).toBe(true);
      expect(holds(resume({ about: 'Склады' }), [skilled(['Excel'])])).toBe(true);
    });

    it('перевод навыка не сохранился: на другом языке навык узнаётся по записи, убранный — нет', () => {
      const line = 'Built warehouse intake for the whole region';
      const english = resume({ about: line, skills: [{ id: 's1', name: 'Procurement' }] });
      const now = (skills: object[]) => [
        resume({ about: 'Строю складские процессы по всему региону', skills }),
        resume({ about: line, skills }),
      ];
      expect(holds(english, now([{ id: 's1', name: 'Закупки' }]))).toBe(true);
      expect(holds(english, now([{ id: 's2', name: 'Логистика' }]))).toBe(false);
    });

    it('на том же языке другое имя под прежней записью — другой навык', () => {
      const named = (name: string) => resume({ about: 'Строю складские процессы', skills: [{ id: 's1', name }] });
      expect(holds(named('Закупки'), [named('Логистика')])).toBe(false);
    });
  });
});
