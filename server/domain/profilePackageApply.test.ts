import { describe, expect, it } from 'vitest';
import type { PackageContent, PackageLine } from './profilePackage';
import {
  applyPackage,
  InvalidPackageEditError,
  packageUndo,
  undoPackage,
} from './profilePackageApply';
import type { ResumeDraft } from './resumeDraft';

const draft: ResumeDraft = {
  candidate: { about: 'Первый абзац.\nВторой абзац.', aboutMemoryId: 'about-1' },
  experience: [
    {
      id: 'exp-1',
      chronologyMemoryId: 'c1',
      title: 'Мастер',
      employer: 'Цех',
      startDate: '2020',
      current: true,
      bulletMemoryIds: ['b1', 'raw', 'b2'],
    },
  ],
  skills: [{ id: 's1', name: 'Сварка' }],
  education: [],
  languages: [],
  projects: [{ id: 'p1', name: 'Стенд', description: 'Старое описание.' }],
};
const line = (value: Partial<PackageLine> & Pick<PackageLine, 'id' | 'kind'>): PackageLine => ({
  group: '',
  text: '',
  sourceFactIds: [],
  ...value,
});
const lines: PackageLine[] = [
  line({
    id: 'l1',
    kind: 'about',
    text: 'Новый второй.',
    aboutMode: 'paragraph',
    previous: 'Второй абзац.',
  }),
  line({
    id: 'l2',
    kind: 'result',
    text: 'Обучил 5 сварщиков.',
    experienceId: 'exp-1',
    replacesMemoryIds: ['raw'],
    previous: 'обучили сварщиков',
    sourceFactIds: ['r1'],
  }),
  line({ id: 'l3', kind: 'teamSize', text: '12', experienceId: 'exp-1' }),
  line({
    id: 'l4',
    kind: 'place',
    text: 'Инженер · Верфь',
    fields: { title: 'Инженер', employer: 'Верфь', startDate: '2016', endDate: '2019' },
  }),
  line({
    id: 'l5',
    kind: 'result',
    text: 'Собрал 3 корпуса.',
    experienceId: 'l4',
    dependsOn: 'l4',
  }),
  line({
    id: 'l6',
    kind: 'project',
    text: 'Новое описание.',
    projectId: 'p1',
    previous: 'Старое описание.',
    fields: { name: 'Стенд', url: 'https://stend.example' },
  }),
  line({ id: 'l7', kind: 'skill', text: 'Обучение' }),
  line({ id: 'l8', kind: 'skill', text: 'сварка' }),
  line({ id: 'l9', kind: 'wish', text: 'Без ночных смен', wishKind: 'constraint' }),
  line({ id: 'l10', kind: 'tools', text: 'Kemppi, ESAB', experienceId: 'exp-1' }),
];
const content: PackageContent = { lines, droppedFactIds: ['weak'], messageIds: ['m1'] };

function run(decision = { excluded: [] as string[], edits: [] as { id: string; text: string }[] }) {
  let next = 0;
  return applyPackage({
    draft,
    content,
    decision,
    statements: new Map([
      ['raw', 'обучили сварщиков'],
      ['b1', 'Варил швы.'],
      ['b2', 'Вёл журнал.'],
    ]),
    newId: () => `new-${(next += 1)}`,
    now: '2026-12-23T10:00:00.000Z',
  });
}

const apply = (changed: ResumeDraft, picked: PackageLine[], excluded: string[] = []) => {
  let next = 0;
  return applyPackage({
    draft: changed,
    content: { lines: picked, droppedFactIds: [], messageIds: ['m1'] },
    decision: { excluded, edits: [] },
    statements: new Map([['raw', 'обучили сварщиков']]),
    newId: () => `new-${(next += 1)}`,
    now: '2026-12-23T10:00:00.000Z',
  });
};

describe('applyPackage', () => {
  it('вносит все строки в свои разделы и не трогает исходный черновик', () => {
    const before = structuredClone(draft);
    const applied = run();
    const [first, second] = applied.draft.experience;
    expect(draft).toEqual(before);
    expect(applied.draft.candidate.about).toBe('Первый абзац.\nНовый второй.');
    expect(applied.draft.candidate.aboutMemoryId).toBeUndefined();
    expect(first).toMatchObject({ teamSize: 12, skills: ['Kemppi', 'ESAB'] });
    expect(first!.bulletMemoryIds).toEqual(['b1', 'new-1', 'b2']);
    expect(second).toMatchObject({ title: 'Инженер', employer: 'Верфь', current: false });
    expect(second!.bulletMemoryIds).toHaveLength(1);
    expect(applied.draft.projects).toEqual([
      { id: 'p1', name: 'Стенд', description: 'Новое описание.', url: 'https://stend.example' },
    ]);
    expect(applied.draft.skills!.map((skill) => skill.name)).toEqual(['Сварка', 'Обучение']);
    expect(applied.memories.find((item) => item.kind === 'preference')?.domain).toBe('constraint');
    expect([...applied.supersededFactIds].sort()).toEqual(['r1', 'raw', 'weak']);
  });

  it('исключённая строка не вносится, без нового места не вносятся и его строки', () => {
    const applied = run({ excluded: ['l2', 'l4'], edits: [] });
    expect(applied.draft.experience).toHaveLength(1);
    expect(applied.draft.experience[0]!.bulletMemoryIds).toEqual(['b1', 'raw', 'b2']);
    expect(applied.supersededFactIds).toEqual(['weak']);
    expect(applied.written.map(({ text }) => text)).not.toContain('Собрал 3 корпуса.');
  });

  it('вносит текст, который поправил кандидат, и не принимает пустой', () => {
    const applied = run({ excluded: [], edits: [{ id: 'l2', text: 'Обучил 6 сварщиков.' }] });
    expect(applied.memories.map((item) => item.statement)).toContain('Обучил 6 сварщиков.');
    expect(() => run({ excluded: [], edits: [{ id: 'l2', text: ' ' }] })).toThrow(
      InvalidPackageEditError,
    );
    expect(() => run({ excluded: ['чужая'], edits: [] })).toThrow(InvalidPackageEditError);
  });
});

describe('пока пакет ждал, профиль изменился', () => {
  it('факт строки, которую некуда внести, остаётся в памяти', () => {
    const applied = apply({ ...draft, experience: [] }, [lines[1]!]);
    expect(applied.written).toEqual([]);
    expect(applied.supersededFactIds).toEqual([]);
  });

  it('исключённая строка бережёт общий факт', () => {
    const shared = line({ id: 'x', kind: 'skill', text: 'Наставничество', sourceFactIds: ['r1'] });
    const applied = apply(draft, [lines[1]!, shared], ['x']);
    expect(applied.supersededFactIds).toEqual(['raw']);
  });

  it('не затирает более новую правку кандидата', () => {
    const about = line({
      id: 'a',
      kind: 'about',
      text: 'Новый.',
      aboutMode: 'all',
      previous: 'Прежний.',
    });
    const project = line({
      id: 'p',
      kind: 'project',
      text: 'Из пакета.',
      projectId: 'p1',
      previous: 'Не то.',
    });
    const team = line({ id: 't', kind: 'teamSize', text: '12', experienceId: 'exp-1' });
    const changed = { ...draft, experience: [{ ...draft.experience[0]!, teamSize: 15 }] };
    const applied = apply(changed, [about, project, team]);
    expect(applied.draft.candidate.about).toBe('Первый абзац.\nВторой абзац.\nНовый.');
    expect(applied.draft.projects![0]!.description).toBe('Старое описание.');
    expect(applied.draft.experience[0]!.teamSize).toBe(15);
  });

  it('строку, которую кандидат переписал, не убирает и не снимает', () => {
    const remove = line({
      id: 'd',
      kind: 'remove',
      text: '',
      previous: 'прежние слова',
      experienceId: 'exp-1',
      replacesMemoryIds: ['raw'],
    });
    const applied = apply(draft, [remove]);
    expect(applied.draft.experience[0]!.bulletMemoryIds).toContain('raw');
    expect(applied.supersededFactIds).toEqual([]);
  });

  it('«О себе» не повторяет текст, который внёс соседний пакет', () => {
    const own = 'Руковожу складом и командой из девяти кладовщиков.';
    const changed = { ...draft, candidate: { ...draft.candidate, about: own } };
    const about = line({
      id: 'a',
      kind: 'about',
      text: 'Руковожу складом, командой девяти кладовщиков.',
      aboutMode: 'all',
      previous: 'Прежний.',
    });
    expect(apply(changed, [about]).draft.candidate.about).toBe(own);
  });

  it('«О себе» с пустыми строками между абзацами заменяет, а не дописывает', () => {
    const changed = { ...draft, candidate: { ...draft.candidate, about: 'Первый.\n\nВторой.' } };
    const about = line({
      id: 'a',
      kind: 'about',
      text: 'Новый.',
      aboutMode: 'all',
      previous: 'Первый.\nВторой.',
    });
    expect(apply(changed, [about]).draft.candidate.about).toBe('Новый.');
  });

  it('место, которое уже завели, не дублирует и дописывает в него строки', () => {
    const yard = {
      id: 'yard',
      chronologyMemoryId: 'c2',
      title: 'Инженер',
      employer: 'Верфь',
      current: false,
      bulletMemoryIds: [],
    };
    const changed = { ...draft, experience: [...draft.experience, yard] };
    const applied = apply(changed, [lines[3]!, lines[4]!]);
    expect(applied.draft.experience).toHaveLength(2);
    expect(applied.draft.experience[1]!.bulletMemoryIds).toHaveLength(1);
    expect(applied.written).toMatchObject([{ kind: 'result', text: 'Собрал 3 корпуса.' }]);
  });
});

describe('перенос результата', () => {
  const moved = [
    lines[3]!,
    line({
      id: 'l5',
      kind: 'result',
      text: 'Обучил 5 сварщиков.',
      experienceId: 'l4',
      dependsOn: 'l4',
      replacesMemoryIds: ['raw'],
      previous: 'обучили сварщиков',
    }),
  ];

  it('строка уходит с прежнего места, отмена возвращает её туда же', () => {
    const applied = apply(draft, moved);
    const [first, second] = applied.draft.experience;
    expect(first!.bulletMemoryIds).toEqual(['b1', 'b2']);
    expect(second!.bulletMemoryIds).toHaveLength(1);
    expect(applied.replacedFactIds).toEqual(['raw']);
    expect(undoPackage(applied.draft, packageUndo(draft, applied.draft))).toEqual(draft);
  });

  it('слова, из которых была написана ушедшая строка, уходят с ней', () => {
    const bullets = [
      { memoryId: 'raw', experienceId: 'exp-1', sourceFactIds: ['told', 'shared'] },
      { memoryId: 'b1', experienceId: 'exp-1', sourceFactIds: ['shared'] },
    ];
    const factRewrites = [{ id: 'rw', appliedAt: 'x', bullets, declinedFactIds: [] }];
    const applied = apply({ ...draft, factRewrites }, moved);
    expect(applied.replacedFactIds).toEqual(['raw', 'told']);
  });
});

describe('undoPackage', () => {
  it('строку пакета, которую кандидат поправил, не удаляет', () => {
    const applied = run();
    const undo = packageUndo(draft, applied.draft);
    const undone = undoPackage(applied.draft, undo, new Set(['new-1']));
    expect(undone.experience[0]!.bulletMemoryIds).toContain('new-1');
    expect(undone.experience[0]!.bulletMemoryIds).toContain('raw');
  });
  it('возвращает профиль точно как был', () => {
    const applied = run();
    expect(undoPackage(applied.draft, packageUndo(draft, applied.draft))).toEqual(draft);
  });

  it('оставляет то, что кандидат поправил после внесения', () => {
    const applied = run();
    const undo = packageUndo(draft, applied.draft);
    const later: ResumeDraft = {
      ...applied.draft,
      candidate: { ...applied.draft.candidate, headline: 'Сварщик' },
      experience: applied.draft.experience.map((entry) =>
        entry.id === 'exp-1'
          ? {
              ...entry,
              title: 'Старший мастер',
              bulletMemoryIds: [...entry.bulletMemoryIds, 'mine'],
            }
          : entry,
      ),
    };
    const undone = undoPackage(later, undo);
    expect(undone.candidate.headline).toBe('Сварщик');
    expect(undone.experience).toHaveLength(1);
    expect(undone.experience[0]).toMatchObject({ title: 'Старший мастер' });
    expect(undone.experience[0]!.teamSize).toBeUndefined();
    expect(undone.experience[0]!.bulletMemoryIds).toEqual(['b1', 'raw', 'b2', 'mine']);
  });
});
