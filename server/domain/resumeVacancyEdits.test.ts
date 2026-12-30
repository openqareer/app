import { describe, expect, it } from 'vitest';
import { NO_EDIT_CHOICES } from '../../shared/resumeVacancyEdits';
import { buildTargetedResumeSlice } from './resumeStudioTargeted';
import type { TargetedResumeSlice } from './resumeStudioTypes';
import {
  editSource,
  keepsSourceNumbers,
  resumeVacancyEdits,
  shownEdits,
  tailorResumeSlice,
  withDecision,
} from './resumeVacancyEdits';

const bullet = (memoryId: string, value: string) => ({
  memoryId,
  value,
  sourceMessageIds: [],
  reviewFlags: [],
});
const slice = {
  requirements: [{ requirement: 'Kubernetes', matched: true }],
  document: {
    experience: [
      {
        id: 'e1',
        bullets: [
          bullet('a', 'Вела бэкенд'),
          bullet('b', 'Стек: Go'),
          bullet('c', 'Перевела платформу на Kubernetes, 2024'),
        ],
      },
      { id: 'e2', bullets: [bullet('d', 'Kubernetes с нуля'), bullet('f', 'Дежурства')] },
    ],
  },
} as unknown as TargetedResumeSlice;

const order = (value: TargetedResumeSlice) =>
  value.document.experience[0]!.bullets.map((item) => item.value);

describe('правки резюме под вакансию (B785)', () => {
  it('правка — только пункт, который поднялся; причина — требование вакансии', () => {
    expect(resumeVacancyEdits(slice, NO_EDIT_CHOICES)).toEqual([
      {
        id: 'e1:c',
        text: 'Перевела платформу на Kubernetes, 2024',
        why: 'Kubernetes',
        cancelled: false,
      },
    ]);
    expect(order(tailorResumeSlice(slice, NO_EDIT_CHOICES))).toEqual([
      'Перевела платформу на Kubernetes, 2024',
      'Вела бэкенд',
      'Стек: Go',
    ]);
  });

  it('отмена оставляет пункт на месте, возврат поднимает снова', () => {
    const cancelled = withDecision(NO_EDIT_CHOICES, { action: 'cancel', id: 'e1:c' }, 'x');
    expect(order(tailorResumeSlice(slice, cancelled))[2]).toContain('Kubernetes');
    expect(resumeVacancyEdits(slice, cancelled)[0]?.cancelled).toBe(true);
    expect(withDecision(cancelled, { action: 'restore', id: 'e1:c' }, 'x')).toEqual(
      NO_EDIT_CHOICES,
    );
  });

  it('изменённый текст встаёт в резюме; исходный текст снимает изменение', () => {
    const source = editSource(slice, 'e1:c')!;
    const changed = withDecision(
      NO_EDIT_CHOICES,
      { action: 'text', id: 'e1:c', text: 'Kubernetes в 2024' },
      source,
    );
    expect(order(tailorResumeSlice(slice, changed))[0]).toBe('Kubernetes в 2024');
    expect(withDecision(changed, { action: 'text', id: 'e1:c', text: source }, source)).toEqual(
      NO_EDIT_CHOICES,
    );
    expect(editSource(slice, 'e2:d')).toBeNull();
  });

  it('новых чисел в тексте быть не может', () => {
    expect(keepsSourceNumbers('Kubernetes, 2024', 'На Kubernetes в 2024')).toBe(true);
    expect(keepsSourceNumbers('Сократила на 30%', 'На Kubernetes в 2024')).toBe(false);
  });
});

describe('порядок мест и причина правки (B785)', () => {
  const place = (id: string, start: string | null, end: string | null, value: string) => ({
    id,
    title: bullet('t' + id, 'Роль'),
    employer: null,
    location: null,
    startDate: start ? bullet('s' + id, start) : null,
    endDate: end ? bullet('e' + id, end) : null,
    current: { ...bullet('c' + id, ''), value: !end && Boolean(start) },
    bullets: [bullet('o' + id, 'Вела группу'), bullet('b' + id, value)],
  });
  const master = {
    kind: 'master',
    contact: { fullName: 'A', email: null, phone: null, location: null, links: [] },
    experience: [
      place('vk', '2020-01', '2023', 'Сервис на Go'),
      place('none', null, null, 'Go'),
      place('opti', '2025-02', null, 'Запуск go-to-market (GTM)'),
      place('old', '2016', '2020-01', 'Отчёты'),
    ],
    education: [],
    languages: [],
    unknowns: [],
  } as unknown as Parameters<typeof buildTargetedResumeSlice>[0];
  const targeted = buildTargetedResumeSlice(master, { title: 'x', requirements: ['Go'] });

  it('места от последнего к раннему, без дат — внизу', () => {
    expect(targeted.document.experience.map((item) => item.id)).toEqual([
      'opti',
      'vk',
      'old',
      'none',
    ]);
  });

  it('go-to-market под «Go» не поднимается', () => {
    const edits = resumeVacancyEdits(targeted, NO_EDIT_CHOICES);
    expect(edits.map((item) => item.id)).toEqual(['vk:bvk', 'none:bnone']);
  });
});

describe('B955: формулировка под вакансию после исправления факта', () => {
  const slice = (text: string) => {
    const claim = (value: string, memoryId: string) => ({ value, memoryId, sourceMessageIds: [], reviewFlags: [] });
    const place = { id: 'p', bullets: [claim('Отчёты', 'b0'), claim(text, 'b1')] };
    return { document: { experience: [place] }, requirements: [{ requirement: 'Go', matched: true }] } as never;
  };
  const choices = { ...NO_EDIT_CHOICES, texts: { 'p:b1': 'Ускорил сервис на Go на 40%' } };
  const first = (text: string) => tailorResumeSlice(slice(text), choices).document.experience[0]!.bullets[0]!.value;

  it('прежнее число в резюме не возвращается', () => {
    expect(first('Сервис на Go быстрее на 40%')).toBe('Ускорил сервис на Go на 40%');
    expect(first('Сервис на Go быстрее на 20%')).toBe('Сервис на Go быстрее на 20%');
    expect(resumeVacancyEdits(slice('Сервис на Go быстрее на 20%'), choices)[0]?.text).toBe('Сервис на Go быстрее на 20%');
  });
});

// B930 на проде: «Что изменено · 1» называло строку, которой в резюме нет (она в «Не вошло»).
describe('«Что изменено» только о напечатанных строках', () => {
  const printed = (ids: readonly string[]) =>
    ({ experience: [{ id: 'e1', bullets: ids.map((memoryId) => ({ memoryId })) }] }) as never;
  const edit = (patch: object) => ({ id: 'e1:c', text: 'Перевела платформу на Kubernetes, 2024', why: 'Kubernetes', cancelled: false, ...patch });

  it('переписанная строка вне листа не считается', () => {
    const rewritten = edit({ text: 'Перевела платформу на Kubernetes' });
    expect(shownEdits([rewritten], slice, printed(['a', 'b']))).toEqual([]);
    expect(shownEdits([rewritten], slice, printed(['a', 'b', 'c']))).toEqual([rewritten]);
  });

  it('отменённая остаётся, чтобы её вернуть', () => {
    const cancelled = edit({ cancelled: true });
    expect(shownEdits([cancelled], slice, printed(['a', 'b']))).toEqual([cancelled]);
  });
});
