import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { HhResumeCopy, HhResumeEdit } from '../../../../../shared/hhCandidateSession';
import { createHiddenCopy, type HiddenCopyDeps, type HiddenCopyStep } from './hhHiddenCopy';

const item = (id: string, title = 'CTO') => ({ id, title, url: `https://hh.ru/resume/${id}` });
const PLACES = [{ employer: 'Ромашка', title: 'CTO', period: '2020', text: 'Вёл платформу' }];
const SKILLS: HhResumeEdit = {
  id: 's',
  section: 'skills',
  was: 'Go',
  now: 'Go, Kotlin',
  added: ['Kotlin'],
};
const SOURCE = { id: 'src', title: 'CTO' };
const KNOWN = ['src', 'other'];

let log: string[];
let listed: (ReturnType<typeof item> & { draft?: true })[];
let saved: (HhResumeCopy | null)[];
let deps: { -readonly [K in keyof HiddenCopyDeps]: ReturnType<typeof vi.fn> };

beforeEach(() => {
  log = [];
  saved = [];
  listed = [item('src'), item('other', 'COO')];
  const act = (name: string, result: object) =>
    vi.fn(async (...args: unknown[]) => {
      log.push(`${name} ${String(typeof args[0] === 'string' ? args[0] : '')}`.trim());
      return result;
    });
  deps = {
    readList: vi.fn(async () => ({ kind: 'ready', resumes: listed })),
    readContent: vi.fn(async (entry: { id: string; title: string }) => ({
      id: entry.id,
      title: entry.title,
      text: 'x',
      sections: { title: entry.title, about: '', skills: [], places: PLACES },
    })),
    copy: vi.fn(async () => {
      log.push('copy');
      listed = [...listed, item('new')];
      return { outcome: 'copied', copyId: 'new' };
    }),
    hide: act('hide', { outcome: 'hidden' }),
    publish: act('publish', { outcome: 'published' }),
    remove: vi.fn(async (id: string) => {
      log.push(`remove ${id}`);
      listed = listed.filter((entry) => entry.id !== id);
      return { outcome: 'deleted' };
    }),
    edit: vi.fn(async (input: { section: string; resumeId: string }) => {
      log.push(`edit ${input.section} ${input.resumeId}`);
      return { outcome: 'applied' };
    }),
    saveCopy: vi.fn(async (copy: HhResumeCopy | null) => {
      saved.push(copy);
      log.push(`save ${copy?.stage ?? 'none'}`);
    }),
    choose: vi.fn(async () => undefined),
    edits: vi.fn(async () => [SKILLS]),
    pause: vi.fn(async () => undefined),
  };
});

const steps: HiddenCopyStep[] = [];
const create = (started?: HhResumeCopy) =>
  createHiddenCopy(
    deps as unknown as HiddenCopyDeps,
    { source: SOURCE, vacancyTitle: 'Head of Platform', started },
    (step) => steps.push(step),
  );

describe('B787: скрытая копия резюме hh.ru', () => {
  it('скрывает копию до первой правки, сверяет видимость после должности и в конце', async () => {
    expect(await create()).toEqual({ ok: true, copyId: 'new' });
    expect(log).toEqual([
      'save creating',
      'copy',
      'save creating',
      'hide new',
      'save hidden',
      'edit title new',
      'hide new',
      'edit skills new',
      'hide new',
      'save ready',
    ]);
    expect(deps.copy).toHaveBeenCalledWith('src', KNOWN);
    expect(deps.choose).toHaveBeenCalledTimes(2);
  });

  it('правит только копию', async () => {
    await create();
    for (const [input] of deps.edit.mock.calls)
      expect((input as { resumeId: string }).resumeId).toBe('new');
  });

  it('не скрылась — копия удалена, ничего не заполнено', async () => {
    deps.hide.mockResolvedValue({ outcome: 'failed', failureCode: 'visibility_unconfirmed' });
    expect(await create()).toEqual({ ok: false, code: 'copy_removed' });
    expect(deps.hide).toHaveBeenCalledTimes(2);
    expect(deps.remove).toHaveBeenCalledWith('new', KNOWN);
    expect(deps.edit).not.toHaveBeenCalled();
    expect(deps.choose).not.toHaveBeenCalled();
    expect(saved.at(-1)).toBeNull();
  });

  it.each([
    ['visibility_unconfirmed', 'copy_left_visible'],
    ['captcha', 'copy_left_captcha'],
  ])(
    'не скрылась (%s) и не удалилась — об этом сказано, повтор возьмёт ту же копию',
    async (code, shown) => {
      deps.hide.mockResolvedValue({ outcome: 'failed', failureCode: code });
      deps.remove.mockResolvedValue({ outcome: 'failed', failureCode: 'delete_unconfirmed' });
      expect(await create()).toEqual({ ok: false, code: shown });
      expect(saved.at(-1)).toMatchObject({ copyId: 'new', stage: 'creating' });
      deps.hide.mockResolvedValue({ outcome: 'hidden' });
      expect(await create(saved.at(-1)!)).toEqual({ ok: true, copyId: 'new' });
      expect(deps.copy).toHaveBeenCalledOnce();
    },
  );

  it('непрочитанный список не значит, что копия удалена', async () => {
    deps.hide.mockResolvedValue({ outcome: 'failed', failureCode: 'editor_missing' });
    deps.remove.mockImplementation(async () => {
      deps.readList.mockResolvedValue({ kind: 'empty' });
      return { outcome: 'deleted' };
    });
    expect(await create()).toEqual({ ok: false, code: 'copy_left_visible' });
  });

  it('запись на сервере не удалась — копия всё равно скрыта', async () => {
    deps.saveCopy.mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('offline'));
    expect(await create()).toMatchObject({ ok: false });
    expect(deps.hide).toHaveBeenCalledOnce();
    expect(deps.edit).not.toHaveBeenCalled();
  });

  it('после должности hh.ru открыл копию всем и не скрыл — удаляем', async () => {
    deps.hide
      .mockResolvedValueOnce({ outcome: 'hidden' })
      .mockResolvedValue({ outcome: 'failed', failureCode: 'x' });
    expect(await create()).toEqual({ ok: false, code: 'copy_removed' });
    expect(deps.edit).toHaveBeenCalledOnce();
  });

  it('20 резюме — ошибка, hh.ru не трогаем', async () => {
    listed = Array.from({ length: 20 }, (_, index) => item(index === 0 ? 'src' : `r${index}`));
    expect(await create()).toEqual({ ok: false, code: 'limit_reached' });
    expect(deps.copy).not.toHaveBeenCalled();
    expect(deps.remove).not.toHaveBeenCalled();
  });

  it('предел назвал сам hh.ru — начатое снято', async () => {
    deps.copy.mockResolvedValue({ outcome: 'failed', failureCode: 'limit_reached' });
    expect(await create()).toEqual({ ok: false, code: 'limit_reached' });
    expect(saved.at(-1)).toBeNull();
  });

  it('B787: hh.ru не открыл меню — до копии не дошло, начатое снято, повтор возможен', async () => {
    deps.copy.mockResolvedValue({ outcome: 'failed', failureCode: 'menu_timeout' });
    expect(await create()).toEqual({ ok: false, code: 'menu_timeout' });
    expect(saved.at(-1)).toBeNull();
  });

  it('ответа hh.ru нет, а копия в списке — берём её, второй раз не нажимаем', async () => {
    deps.copy.mockImplementation(async () => {
      listed = [...listed, item('new')];
      throw new Error('session_window_missing');
    });
    expect(await create()).toEqual({ ok: true, copyId: 'new' });
    expect(deps.copy).toHaveBeenCalledOnce();
  });

  it('повтор после сбоя находит копию, появившуюся с начала', async () => {
    listed = [...listed, item('new')];
    expect(await create({ sourceId: 'src', knownIds: KNOWN, stage: 'creating' })).toEqual({
      ok: true,
      copyId: 'new',
    });
    expect(deps.copy).not.toHaveBeenCalled();
  });

  it.each([[[item('new'), item('new2')]], [[item('mine', 'Моё новое резюме')]]])(
    'непонятно, какое резюме копия, — останавливаемся и чужое не трогаем',
    async (extra) => {
      listed = [...listed, ...extra];
      expect(await create({ sourceId: 'src', knownIds: KNOWN, stage: 'creating' })).toEqual({
        ok: false,
        code: 'copy_ambiguous',
      });
      expect(deps.copy).not.toHaveBeenCalled();
      expect(deps.hide).not.toHaveBeenCalled();
      expect(deps.remove).not.toHaveBeenCalled();
    },
  );

  it('отказ правки останавливает заполнение, копия скрыта и остаётся для повтора', async () => {
    deps.edit.mockResolvedValue({ outcome: 'failed', failureCode: 'field_locked' });
    expect(await create()).toEqual({ ok: false, code: 'field_locked' });
    expect(saved.at(-1)).toMatchObject({ copyId: 'new', stage: 'hidden' });
    expect(deps.remove).not.toHaveBeenCalled();
  });

  it('B787: «не вошёл» после нажатия — копия найдена в списке, вторая не создаётся', async () => {
    let calls = 0;
    deps.readList.mockImplementation(async () => {
      calls += 1;
      return { kind: 'ready', resumes: calls === 1 ? listed : [...listed, item('new')] };
    });
    deps.copy.mockResolvedValue({ outcome: 'failed', failureCode: 'not_signed_in' });
    await create();
    expect(deps.copy).toHaveBeenCalledTimes(1);
    expect(deps.hide.mock.calls[0]?.[0]).toBe('new');
  });

  it('B787: сбой копии и непрочитанный список — начатое не забывается', async () => {
    let calls = 0;
    deps.readList.mockImplementation(async () => {
      calls += 1;
      if (calls > 1) throw new Error('hh_resumes_not_read');
      return { kind: 'ready', resumes: listed };
    });
    deps.copy.mockResolvedValue({ outcome: 'failed', failureCode: 'menu_missing' });
    expect(await create()).toEqual({ ok: false, code: 'menu_missing' });
    expect(saved).not.toContainEqual(null);
    expect(saved.at(-1)).toMatchObject({ sourceId: 'src', stage: 'creating' });
  });

  it('нет входа — ничего не начато', async () => {
    deps.readList.mockResolvedValue({ kind: 'signed_out' });
    expect(await create()).toEqual({ ok: false, code: 'not_signed_in' });
    expect(saved).toEqual([]);
  });
  it('копии нет в свёрнутом списке hh.ru — читается по своему адресу и заполняется', async () => {
    const started = { sourceId: 'src', knownIds: KNOWN, stage: 'hidden' as const, copyId: 'new' };
    expect(await create(started)).toEqual({ ok: true, copyId: 'new' });
    expect(deps.copy).not.toHaveBeenCalled();
    expect(deps.readContent).toHaveBeenCalledWith(item('new', 'Резюме hh.ru'));
    expect(log).toContain('edit skills new');
    const [list] = deps.choose.mock.calls[0] as [ReturnType<typeof item>[]];
    expect(list.map((entry) => entry.id)).toEqual(['src', 'other', 'new']);
  });
  it('копия — черновик, после должности так и не опубликован: кроме должности ничего не правится', async () => {
    listed = [...listed, { ...item('new', 'Должность не указана'), draft: true }];
    deps.readContent.mockRejectedValue(new Error('hh_resume_not_read'));
    const started = { sourceId: 'src', knownIds: KNOWN, stage: 'hidden' as const, copyId: 'new' };
    expect(await create(started)).toEqual({ ok: false, code: 'copy_needs_publish' });
    expect(deps.edit).toHaveBeenCalledOnce();
  });
  it('копия-черновик: сначала должность вакансии, видимость сверена, затем остальные правки', async () => {
    listed = [...listed, { ...item('new', 'Должность не указана'), draft: true }];
    deps.edit.mockImplementation(
      async (input: { section: string; resumeId: string; text: string }) => {
        log.push(`edit ${input.section} ${input.resumeId}`);
        if (input.section === 'title')
          listed = [...listed.filter((e) => e.id !== 'new'), item('new', input.text)];
        return { outcome: 'applied' };
      },
    );
    const started = { sourceId: 'src', knownIds: KNOWN, stage: 'hidden' as const, copyId: 'new' };
    expect(await create(started)).toEqual({ ok: true, copyId: 'new' });
    expect(deps.edit.mock.calls[0][0]).toMatchObject({
      section: 'title',
      resumeId: 'new',
      text: 'Head of Platform',
    });
    expect(log.slice(0, 6)).toEqual([
      'save hidden',
      'hide new',
      'save hidden',
      'edit title new',
      'hide new',
      'edit skills new',
    ]);
  });

  it('черновик после должности не опубликован — остановка до публикации', async () => {
    listed = [...listed, { ...item('new', 'Должность не указана'), draft: true }];
    const started = { sourceId: 'src', knownIds: KNOWN, stage: 'hidden' as const, copyId: 'new' };
    expect(await create(started)).toEqual({ ok: false, code: 'copy_needs_publish' });
    expect(log.filter((line) => line.startsWith('edit'))).toEqual(['edit title new']);
  });
  it('черновика нет в списке .app и он не читается по адресу — тоже черновик: сначала должность', async () => {
    let drafted = true;
    const readable = deps.readContent.getMockImplementation() as (
      entry: object,
    ) => Promise<unknown>;
    deps.readContent.mockImplementation(async (entry: { id: string; title: string }) => {
      if (entry.id === 'new' && drafted) throw new Error('hh_resume_not_read');
      return readable(entry);
    });
    deps.edit.mockImplementation(
      async (input: { section: string; resumeId: string; text: string }) => {
        log.push(`edit ${input.section} ${input.resumeId}`);
        if (input.section === 'title') drafted = false;
        return { outcome: 'applied' };
      },
    );
    const started = { sourceId: 'src', knownIds: KNOWN, stage: 'hidden' as const, copyId: 'new' };
    expect(await create(started)).toEqual({ ok: true, copyId: 'new' });
    expect(deps.edit.mock.calls[0][0]).toMatchObject({
      section: 'title',
      text: 'Head of Platform',
    });
    expect(log.filter((line) => line.startsWith('edit'))).toEqual([
      'edit title new',
      'edit skills new',
    ]);
  });

  it('невидимый в списке черновик так и не читается после должности — остановка до публикации', async () => {
    deps.readContent.mockRejectedValue(new Error('hh_resume_not_read'));
    const started = { sourceId: 'src', knownIds: KNOWN, stage: 'hidden' as const, copyId: 'new' };
    expect(await create(started)).toEqual({ ok: false, code: 'copy_needs_publish' });
    expect(log.filter((line) => line.startsWith('edit'))).toEqual(['edit title new']);
  });
  it('copyId из оригиналов владельца (knownIds) — ни одной правки, остановка', async () => {
    const started = { sourceId: 'src', knownIds: KNOWN, stage: 'hidden' as const, copyId: 'other' };
    expect(await create(started)).toEqual({ ok: false, code: 'not_a_copy' });
    expect(deps.edit).not.toHaveBeenCalled();
    expect(deps.hide).not.toHaveBeenCalled();
    expect(deps.publish).not.toHaveBeenCalled();
  });

  it('черновик после должности публикуется скрытым в окне hh.ru, видимость сверена, затем правки', async () => {
    listed = [...listed, { ...item('new', 'Должность не указана'), draft: true }];
    deps.publish.mockImplementation(async (id: string, known: readonly string[]) => {
      log.push(`publish ${id} ${known.join(',')}`);
      listed = [...listed.filter((e) => e.id !== 'new'), item('new', 'Head of Platform')];
      return { outcome: 'published', copyId: id };
    });
    const started = { sourceId: 'src', knownIds: KNOWN, stage: 'hidden' as const, copyId: 'new' };
    expect(await create(started)).toEqual({ ok: true, copyId: 'new' });
    const at = log.indexOf('publish new src,other');
    expect(log.slice(at - 2, at + 3)).toEqual([
      'edit title new',
      'hide new',
      'publish new src,other',
      'hide new',
      'edit skills new',
    ]);
  });

  it('публикация отказала (видимость не «скрыто») — остановка с её кодом, правок дальше нет', async () => {
    listed = [...listed, { ...item('new', 'Должность не указана'), draft: true }];
    deps.publish.mockResolvedValue({ outcome: 'failed', failureCode: 'visibility_not_hidden' });
    const started = { sourceId: 'src', knownIds: KNOWN, stage: 'hidden' as const, copyId: 'new' };
    expect(await create(started)).toEqual({ ok: false, code: 'visibility_not_hidden' });
    expect(log.filter((line) => line.startsWith('edit'))).toEqual(['edit title new']);
  });
});

describe('B868: копия с двумя версиями одного места', () => {
  const withPlaces = (places: typeof PLACES) =>
    deps.readContent.mockImplementation(async (entry: { id: string; title: string }) => ({
      id: entry.id,
      title: entry.title,
      text: 'x',
      sections: { title: entry.title, about: '', skills: [], places },
    }));

  it('не становится готовой, и в неё ничего не пишется', async () => {
    deps.readContent.mockImplementation(async (entry: { id: string; title: string }) => ({
      id: entry.id,
      title: entry.title,
      text: 'x',
      sections: {
        title: entry.title,
        about: '',
        skills: [],
        places:
          entry.id === 'new' ? [...PLACES, { ...PLACES[0]!, text: 'Вырастил платформу' }] : PLACES,
      },
    }));
    expect(await create()).toEqual({ ok: false, code: 'versions_ambiguous' });
    expect(saved.at(-1)).toMatchObject({ stage: 'hidden' });
    expect(deps.edit).not.toHaveBeenCalled();
  });

  it('две должности в одной компании — это два места, а не две версии', async () => {
    withPlaces([...PLACES, { ...PLACES[0]!, period: '2018 — 2020' }]);
    expect(await create()).toEqual({ ok: true, copyId: 'new' });
  });
});

describe('B868: повтор после потерянной даты окончания', () => {
  const read = (copyPeriod: string) =>
    deps.readContent.mockImplementation(async (entry: { id: string; title: string }) => ({
      id: entry.id,
      title: entry.title,
      text: 'x',
      sections: {
        title: entry.title,
        about: '',
        skills: [],
        places: [{ ...PLACES[0]!, period: entry.id === 'src' ? '2018 — 2020' : copyPeriod }],
      },
    }));

  it('копия, где срок не как в исходном, не становится готовой', async () => {
    read('2018 — по настоящее время');
    expect(await create()).toEqual({ ok: false, code: 'end_date_lost' });
    expect(saved.at(-1)).toMatchObject({ stage: 'hidden' });
  });

  it('тот же срок — готова', async () => {
    read('2018 — 2020');
    expect(await create()).toEqual({ ok: true, copyId: 'new' });
  });
});

describe('B868: страница отдала не все места', () => {
  const read = (cut: 'new' | 'src') =>
    deps.readContent.mockImplementation(async (entry: { id: string; title: string }) => ({
      id: entry.id,
      title: entry.title,
      text: 'x',
      sections: {
        title: entry.title,
        about: '',
        skills: [],
        places: PLACES,
        placesComplete: entry.id !== cut,
      },
    }));

  it('копия, прочитанная не целиком, не становится готовой, и в неё ничего не пишется', async () => {
    read('new');
    expect(await create()).toEqual({ ok: false, code: 'copy_not_read' });
    expect(saved.at(-1)).toMatchObject({ stage: 'hidden' });
    expect(deps.edit).not.toHaveBeenCalled();
  });

  it('исходное, прочитанное не целиком, готовности не даёт', async () => {
    read('src');
    expect(await create()).toEqual({ ok: false, code: 'source_not_read' });
  });

  const counted = (sizes: Record<string, number>) =>
    deps.readContent.mockImplementation(async (entry: { id: string; title: string }) => ({
      id: entry.id,
      title: entry.title,
      text: 'x',
      sections: {
        title: entry.title,
        about: '',
        skills: [],
        places: Array.from({ length: sizes[entry.id] ?? 1 }, (_, index) => ({
          ...PLACES[0]!,
          employer: `Компания ${index}`,
        })),
        placesComplete: true,
      },
    }));

  it('в копии мест не столько, сколько в исходном, — копия прочитана не целиком', async () => {
    counted({ src: 4, new: 3 });
    expect(await create()).toEqual({ ok: false, code: 'copy_not_read' });
    expect(saved.at(-1)).toMatchObject({ stage: 'hidden' });
  });

  it('начатая копия сверяется с резюме, из которого сделана, а не с выбранным сейчас', async () => {
    counted({ src: 1, other: 2, new: 2 });
    listed = [...listed, item('new')];
    const started: HhResumeCopy = {
      sourceId: 'other',
      knownIds: KNOWN,
      stage: 'hidden',
      copyId: 'new',
    };
    expect(await create(started)).toEqual({ ok: true, copyId: 'new' });
    const [, , others] = deps.choose.mock.calls.at(-1) as [unknown, unknown, { id: string }[]];
    expect(others.map((entry) => entry.id)).toEqual(['other']);
  });

  it('исходное, прочитанное в этот проход, сохраняется вместе с копией', async () => {
    counted({ src: 2, new: 2 });
    expect(await create()).toEqual({ ok: true, copyId: 'new' });
    const [, content, others] = deps.choose.mock.calls.at(-1) as [
      unknown,
      { id: string },
      { id: string }[],
    ];
    expect(content.id).toBe('new');
    expect(others.map((entry) => entry.id)).toEqual(['src']);
  });
});

describe('B868: копией с двумя версиями не откликаемся', () => {
  const OLD: HhResumeCopy = { sourceId: 'src', knownIds: KNOWN, stage: 'ready', copyId: 'old' };
  const TWICE = [...PLACES, { ...PLACES[0]!, text: 'Вырастил платформу' }];
  const doubled = (...ids: string[]) =>
    deps.readContent.mockImplementation(async (entry: { id: string; title: string }) => ({
      id: entry.id,
      title: entry.title,
      text: 'x',
      sections: {
        title: entry.title,
        about: '',
        skills: [],
        places: ids.includes(entry.id) ? TWICE : PLACES,
      },
    }));
  const writtenInto = (id: string) =>
    log.filter((line) => line.endsWith(` ${id}`) && !line.startsWith('save '));

  beforeEach(() => {
    listed = [...listed, item('old')];
  });

  it('вместо неё из исходного делается чистая, в испорченную ничего не пишется', async () => {
    doubled('old');
    expect(await create(OLD)).toEqual({ ok: true, copyId: 'new' });
    expect(deps.copy).toHaveBeenCalledWith('src', [...KNOWN, 'old']);
    expect(saved.at(-1)).toMatchObject({ copyId: 'new', replaces: 'old', stage: 'ready' });
    expect(writtenInto('old')).toEqual([]);
    expect(deps.remove).not.toHaveBeenCalled();
  });

  it('чистая тоже с двумя версиями — остановка до правок, третья не делается', async () => {
    doubled('old', 'new');
    expect(await create(OLD)).toEqual({ ok: false, code: 'versions_ambiguous' });
    expect(deps.edit).not.toHaveBeenCalled();
    const again = saved.at(-1)!;
    expect(again).toMatchObject({ copyId: 'new', replaces: 'old', afterDamage: true });
    expect(await create(again)).toEqual({ ok: false, code: 'versions_ambiguous' });
    expect(deps.copy).toHaveBeenCalledTimes(1);
  });

  it('чистая не создалась с первого раза — повтор помнит, что она уже чистая', async () => {
    doubled('old', 'new');
    listed = listed.filter((entry) => entry.id !== 'new');
    const started: HhResumeCopy = {
      sourceId: 'src',
      knownIds: [...KNOWN, 'old'],
      stage: 'creating',
      replaces: 'old',
      afterDamage: true,
    };
    expect(await create(started)).toEqual({ ok: false, code: 'versions_ambiguous' });
    expect(saved.at(-1)).toMatchObject({ copyId: 'new', replaces: 'old', afterDamage: true });
    expect(deps.edit).not.toHaveBeenCalled();
  });

  it('копия, сделанная из-за числа мест, при двух версиях тоже получает одну чистую', async () => {
    doubled('old');
    expect(await create({ ...OLD, replaces: 'older' })).toEqual({ ok: true, copyId: 'new' });
    expect(saved.at(-1)).toMatchObject({ copyId: 'new', replaces: 'old', afterDamage: true });
  });

  it('в исходном две версии — новую копию не заводим', async () => {
    doubled('old', 'src');
    expect(await create(OLD)).toEqual({ ok: false, code: 'versions_ambiguous' });
    expect(deps.copy).not.toHaveBeenCalled();
    expect(deps.saveCopy).not.toHaveBeenCalled();
  });

  it('на hh.ru уже 20 резюме — понятный отказ, испорченная не тронута', async () => {
    doubled('old');
    listed = [...listed, ...Array.from({ length: 17 }, (_, index) => item(`r${index}`))];
    expect(await create(OLD)).toEqual({ ok: false, code: 'limit_reached' });
    expect(deps.copy).not.toHaveBeenCalled();
    expect(deps.saveCopy).not.toHaveBeenCalled();
    expect(writtenInto('old')).toEqual([]);
  });
});

describe('B868: в исходном поменялось число мест', () => {
  const STARTED: HhResumeCopy = {
    sourceId: 'src',
    knownIds: KNOWN,
    stage: 'hidden',
    copyId: 'old',
    sourcePlaces: 1,
  };
  const sized = (sizes: Record<string, number>) =>
    deps.readContent.mockImplementation(async (entry: { id: string; title: string }) => ({
      id: entry.id,
      title: entry.title,
      text: 'x',
      sections: {
        title: entry.title,
        about: '',
        skills: [],
        places: Array.from({ length: sizes[entry.id] ?? 1 }, (_, index) => ({
          ...PLACES[0]!,
          employer: `Компания ${index}`,
        })),
        placesComplete: true,
      },
    }));
  const writtenInto = (id: string) =>
    log.filter((line) => line.endsWith(` ${id}`) && !line.startsWith('save '));

  beforeEach(() => {
    listed = [...listed, item('old')];
  });

  it.each([
    ['число мест записано при создании', STARTED],
    ['копия начата без такой записи', { ...STARTED, sourcePlaces: undefined }],
    ['исходное меняли уже не в первый раз', { ...STARTED, replaces: 'older' }],
  ])('копия делается заново, прежняя не тронута: %s', async (_name, started) => {
    sized({ src: 2, old: 1, new: 2 });
    expect(await create(started)).toEqual({ ok: true, copyId: 'new' });
    const record = { copyId: 'new', replaces: 'old', sourcePlaces: 2, stage: 'ready' };
    expect(saved.at(-1)).toMatchObject(record);
    expect(writtenInto('old')).toEqual([]);
    expect(deps.remove).not.toHaveBeenCalled();
  });

  it('исходное не менялось, а в копии мест другое число — новую не заводим', async () => {
    sized({ src: 2, old: 1 });
    expect(await create({ ...STARTED, sourcePlaces: 2 })).toEqual({
      ok: false,
      code: 'copy_not_read',
    });
    expect(deps.copy).not.toHaveBeenCalled();
  });

  it('на hh.ru уже 20 резюме — понятный отказ, прежняя копия остаётся', async () => {
    sized({ src: 2, old: 1 });
    listed = [...listed, ...Array.from({ length: 17 }, (_, index) => item(`r${index}`))];
    expect(await create(STARTED)).toEqual({ ok: false, code: 'limit_reached' });
    expect(deps.saveCopy).not.toHaveBeenCalled();
    expect(writtenInto('old')).toEqual([]);
  });
});
