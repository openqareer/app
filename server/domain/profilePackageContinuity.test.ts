import { describe, expect, it } from 'vitest';
import type { PackageLine } from './profilePackage';
import { continueDecisions as continued, type EarlierPackage } from './profilePackageContinuity';

const line = (id: string, text: string, over: Partial<PackageLine> = {}): PackageLine => ({
  id,
  kind: 'result',
  group: 'Склад Север',
  text,
  source: [`s-${id}`],
  sourceFactIds: [],
  ...over,
});
const earlier = (lines: PackageLine[], over: Partial<EarlierPackage> = {}): EarlierPackage => ({
  id: 'p1',
  status: 'proposed',
  lines,
  pastLines: [],
  ...over,
});
const continueDecisions = (...input: Parameters<typeof continued>) => continued(...input).lines;
const ERRORS = 'Сократил ошибки сборки на 40 % за счёт адресного хранения.';

describe('решения по строкам переходят в новый пакет', () => {
  it('строка о том же продолжает прежнюю, новая остаётся новой', () => {
    const told = [
      line('l1', ERRORS),
      line('l2', 'Провёл инвентаризацию склада без остановки отгрузки.'),
    ];
    const [fresh, same] = continueDecisions(
      [
        line('l1', 'Обучил 4 новых кладовщиков за год.', { source: ['s-new'] }),
        line('l2', 'За счёт адресного хранения сократил на 40 % ошибки сборки.', {
          source: ['s-l1'],
        }),
      ],
      [earlier(told)],
    );
    expect(fresh!.continues).toBeUndefined();
    expect(same!.continues).toEqual(['p1:l1']);
  });

  it('другое дело из той же фразы и то же дело у другого места — новые строки', () => {
    const next = continueDecisions(
      [
        line('l1', 'Запустил ночную смену отгрузки.', { source: ['s-l1'] }),
        line('l2', ERRORS, { source: ['s-l1'], group: 'Склад Юг' }),
        line('l3', ERRORS, { source: ['s-l1'], kind: 'wish' }),
      ],
      [earlier([line('l1', ERRORS)])],
    );
    expect(next.map((item) => item.continues)).toEqual([undefined, undefined, undefined]);
  });

  it('новое число из нового рассказа делает строку новой', () => {
    const [next] = continueDecisions(
      [
        line('l1', 'Сократил ошибки сборки на 40 %, сэкономил 2 млн ₽.', {
          source: ['s-l1', 's-new'],
        }),
      ],
      [earlier([line('l1', 'Сократил ошибки сборки на 40 %.')])],
    );
    expect(next!.continues).toBeUndefined();
  });

  it('число из уже рассказанной фразы строку новой не делает', () => {
    const old = [
      line('l1', 'Запустил адресное хранение на складе.'),
      line('l2', 'Прошёл путь от замысла до запуска за 4 месяца.'),
    ];
    const text = 'Запустил адресное хранение на складе за 4 месяца.';
    const [next] = continueDecisions(
      [line('l1', text, { source: ['s-l1', 's-l2'] })],
      [earlier(old)],
    );
    expect(next!.continues).toEqual(['p1:l1']);
  });

  it('короткое дело, упомянутое в длинной строке вскользь, — новая строка', () => {
    const long =
      'Запустил сервис аренды от поиска квартиры до договора: подбор, проверка собственника, оплата, сайт на четырёх языках и приложения для Mac и Windows.';
    const [next] = continueDecisions(
      [line('l1', 'Выпустил приложения для Mac и Windows.', { source: ['s-2'] })],
      [earlier([line('l1', long, { source: ['s-1', 's-2'] })])],
    );
    expect(next!.continues).toBeUndefined();
  });

  it('пересказ единственной строки фразы узнаётся по немногим словам', () => {
    const told = { source: ['s-1'] };
    const [next] = continueDecisions(
      [line('l1', 'Отработала два года на кассе без единой недостачи.', told)],
      [earlier([line('l1', 'За два года работы на кассе не допустила ни одной недостачи.', told)])],
    );
    expect(next!.continues).toEqual(['p1:l1']);
  });

  it('две строки одной фразы не путаются между собой', () => {
    const shared = { source: ['s-1'] };
    const old = [
      line('l1', 'Собрал команду склада из 9 человек.', shared),
      line('l2', 'Собрал команду доставки из 5 человек.', shared),
    ];
    const next = continueDecisions(
      [
        { ...old[1]!, id: 'l1' },
        { ...old[0]!, id: 'l2' },
      ],
      [earlier(old)],
    );
    expect(next.map((item) => item.continues)).toEqual([['p1:l2'], ['p1:l1']]);
  });

  it('команда, навык и «О себе»: каждое сравнивается по-своему', () => {
    const team = (id: string, text: string, source: string[]) =>
      line(id, text, { kind: 'teamSize', source });
    const skill = (id: string, text: string) =>
      line(id, text, { kind: 'skill', group: '', source: ['s-1'] });
    const about = (text: string, source: string[]) =>
      line('l9', text, { kind: 'about', group: '', source });
    const old = earlier([
      team('l1', '9', ['s-1']),
      skill('l2', 'Управление проектами'),
      about('Старший кладовщик, смена 9 человек.', ['s-1']),
    ]);
    const next = continueDecisions(
      [
        team('l1', '12', ['s-1', 's-2']),
        skill('l2', 'Управление продуктом'),
        skill('l3', 'Управление проектами'),
        about('Кладовщик с опытом адресного хранения, обучил 4 новичков.', ['s-1', 's-2']),
      ],
      [old],
    );
    expect(next.map((item) => item.continues)).toEqual([
      undefined,
      undefined,
      ['p1:l2'],
      ['p1:l9'],
    ]);
  });

  it.each([
    ['ATS', 'Applicant Tracking Systems (ATS)'],
    ['Applicant Tracking Systems (ATS)', 'ats'],
    ['Machine Learning (ML)', 'ML'],
    ['ML (машинное обучение)', 'ml'],
    ['CI/CD', 'ci / cd'],
  ])('выключенный навык «%s» остаётся выключенным под именем «%s»', (before, after) => {
    const skill = (id: string, text: string, over: Partial<PackageLine> = {}) =>
      line(id, text, { kind: 'skill', group: '', ...over });
    const next = continueDecisions(
      [
        skill('l1', 'Адресное хранение', { source: ['s-2'] }),
        skill('l2', after, { source: ['s-2'] }),
      ],
      [earlier([skill('l7', before, { kept: { off: true } })])],
    );
    expect(next.map(({ kept }) => kept)).toEqual([undefined, { off: true }]);
  });

  it('у навыка с прежним именем решение своё, а не соседа под другим', () => {
    const skill = (id: string, text: string, over: Partial<PackageLine> = {}) =>
      line(id, text, { kind: 'skill', group: '', ...over });
    const next = continueDecisions(
      [skill('l1', 'MCP')],
      [
        earlier([
          skill('l1', 'Model Context Protocol', { kept: { off: true } }),
          skill('l2', 'MCP'),
        ]),
      ],
    );
    expect(next[0]!.kept).toBeUndefined();
  });

  it('новое место узнаётся и с уточнённой должностью, его строки идут за ним', () => {
    const place = (id: string, title: string, source: string[]) =>
      line(id, `${title} · Мастерская`, { kind: 'place', group: 'Мастерская', source });
    const next = continueDecisions(
      [
        place('l1', 'Основатель и мастер', ['s-1', 's-2']),
        line('l2', ERRORS, { group: 'Мастерская', source: ['s-3'] }),
      ],
      [
        earlier([
          place('l1', 'Основатель', ['s-1']),
          line('l2', ERRORS, { group: 'Мастерская', source: ['s-3'] }),
        ]),
      ],
    );
    expect(next.map((item) => item.continues)).toEqual([['p1:l1'], ['p1:l2']]);
  });

  it('новое место узнаётся, когда модель назвала его короче', () => {
    const at = (group: string) => [
      line('l1', `Основатель · ${group}`, { kind: 'place', group, source: ['s-1'] }),
      line('l2', ERRORS, { group, source: ['s-2'] }),
    ];
    const next = continueDecisions(at('Хлебный двор'), [earlier(at('Пекарня «Хлебный двор»'))]);
    expect(next.map((item) => item.continues)).toEqual([['p1:l1'], ['p1:l2']]);
    expect(next[1]!.group).toBe('Хлебный двор');
  });

  it('цепочка пакетов помнит все прежние строки', () => {
    const old = line('l3', ERRORS, { continues: ['p0:l1'], kept: { off: true } });
    const [next] = continueDecisions([line('l1', ERRORS, { source: ['s-l3'] })], [earlier([old])]);
    expect(next).toMatchObject({ continues: ['p1:l3', 'p0:l1'], kept: { off: true } });
  });

  it('внесённый пакет: исключённое остаётся выключенным, поправленное второй раз не вносится', () => {
    const edited = line('l1', 'Участвовал в переходе на адреса.', { original: ERRORS });
    const refused = line('l2', 'Провёл инвентаризацию склада.');
    const plain = line('l3', 'Запустил ночную смену отгрузки.');
    const decided = { lines: [edited, plain], pastLines: [{ ...refused, kept: { off: true } }] };
    const again = [line('l1', ERRORS), line('l2', refused.text), line('l3', plain.text)];
    const applied = continueDecisions(again, [earlier([], { ...decided, status: 'applied' })]);
    expect(applied.map((item) => item.kept)).toEqual([{ off: true }, { off: true }, undefined]);
    expect(applied.every((item) => item.continues === undefined)).toBe(true);
    const reverted = continueDecisions(again, [earlier([], { ...decided, status: 'reverted' })]);
    expect(reverted.map((item) => item.kept)).toEqual([
      { text: edited.text },
      { off: true },
      undefined,
    ]);
  });

  it('внесённый, пока собирался новый, второй раз не вносится', () => {
    const plain = line('l1', ERRORS);
    const [next] = continueDecisions(
      [
        line('l1', 'За счёт адресного хранения сократил на 40 % ошибки сборки.', {
          source: ['s-l1'],
        }),
      ],
      [earlier([plain], { status: 'applied', decidedMeanwhile: true })],
    );
    expect(next!.kept).toEqual({ off: true });
  });

  it('правка, внесённая, отменённая и возвращённая, остаётся правкой и после нового рассказа', () => {
    const own = line('l1', 'Участвовал в переходе на адреса.', { original: ERRORS });
    const [next] = continueDecisions([line('l1', ERRORS)], [earlier([own])]);
    expect(next).toMatchObject({ continues: ['p1:l1'], kept: { text: own.text } });
    const off = { ...own, kept: { off: true } };
    expect(continueDecisions([line('l1', ERRORS)], [earlier([off])])[0]!.kept).toEqual({
      off: true,
      text: own.text,
    });
  });

  it('отклонённый, пока собирался новый: прежнее выключено, новое включено', () => {
    const next = continueDecisions(
      [line('l1', ERRORS), line('l2', 'Обучил 4 кладовщиков.', { source: ['s-new'] })],
      [earlier([line('l1', ERRORS)], { status: 'dismissed', decidedMeanwhile: true })],
    );
    expect(next.map((item) => item.kept)).toEqual([{ off: true }, undefined]);
    expect(next[0]!.continues).toBeUndefined();
  });

  describe('внесённый, пока собирался новый: «О себе» и место', () => {
    const about = (text: string, source: string[], over: Partial<PackageLine> = {}) =>
      line('l1', text, { kind: 'about', group: '', source, aboutMode: 'all', ...over });
    const applied = (lines: PackageLine[], pastLines: PackageLine[] = []) => [
      earlier(lines, { status: 'applied', decidedMeanwhile: true, pastLines }),
    ];
    const OLD = 'Старший кладовщик, смена 9 человек.';
    const NEW = 'Старший кладовщик, смена 9 человек, обучил 4 новичков.';

    it('раздел с новой фразой включён и встаёт вместо внесённого', () => {
      const told = about(NEW, ['s-1', 's-2'], { previous: 'Кладовщик.' });
      const old = about(OLD, ['s-1'], { previous: 'Кладовщик.' });
      const [next] = continueDecisions([told], applied([old]));
      expect(next).toMatchObject({ aboutMode: 'all', previous: OLD });
      expect(next!.kept).toBeUndefined();
      const added = continueDecisions(
        [about(NEW, ['s-1', 's-2'], { aboutMode: 'add' })],
        applied([about(OLD, ['s-1'], { aboutMode: 'add' })]),
      );
      expect(added[0]).toMatchObject({ aboutMode: 'paragraph', previous: OLD });
    });

    it('пересказ без новой фразы и выключенный кандидатом раздел остаются выключенными', () => {
      const same = continueDecisions([about(NEW, ['s-1'])], applied([about(OLD, ['s-1'])]));
      expect(same[0]!.kept).toEqual({ off: true });
      const refused = about(OLD, ['s-1'], { kept: { off: true } });
      const off = continueDecisions([about(NEW, ['s-1', 's-2'])], applied([], [refused]));
      expect(off[0]!.kept).toEqual({ off: true });
    });

    it('новое дело внесённого места не прячется, а само место второй раз не заводится', () => {
      const place = (title: string, source: string[]) =>
        line('l1', `${title} · Мастерская`, {
          ...{ kind: 'place', group: 'Мастерская', source },
          fields: { title, employer: 'Мастерская' },
        });
      const old = place('Основатель', ['s-1']);
      const under = { group: 'Мастерская', dependsOn: 'l1' };
      const fresh = line('l2', 'Обучил 4 мастеров.', { ...under, source: ['s-2'] });
      const known = line('l3', ERRORS, { ...under, source: ['s-3'] });
      const [head, job] = continueDecisions([old, fresh], applied([old]));
      expect([head!.kept, job!.kept]).toEqual([undefined, undefined]);
      const renamed = continueDecisions(
        [place('Основатель и мастер', ['s-1', 's-2'])],
        applied([old]),
      );
      expect(renamed[0]).toMatchObject({ text: old.text, fields: old.fields });
      expect(renamed[0]!.kept).toBeUndefined();
      const repeated = continueDecisions([old, known], applied([old, known]));
      expect(repeated.map((item) => item.kept)).toEqual([{ off: true }, { off: true }]);
    });
  });

  it('строка, которую второй пакет не повторил, узнаётся в третьем', () => {
    const second = continued(
      [line('l1', 'Обучил 4 кладовщиков.')],
      [earlier([line('l3', ERRORS)])],
    );
    expect(second.pastLines).toMatchObject([{ text: ERRORS, continues: ['p1:l3'] }]);
    const [third] = continueDecisions(
      [line('l1', ERRORS)],
      [earlier(second.lines, { id: 'p2', pastLines: second.pastLines })],
    );
    expect(third!.continues).toEqual(['p1:l3']);
  });

  it('другое дело той же фразы и похожий навык другой фразы — новые', () => {
    const next = continueDecisions(
      [
        line('l1', 'Обучил новичков отгрузке на складе.', { source: ['s-1'] }),
        line('l2', 'Управление складскими запасами', { kind: 'skill', source: ['s-2'] }),
      ],
      [
        earlier([
          line('l1', 'Сократил сроки отгрузки на складе.', { source: ['s-1'] }),
          line('l2', 'Управление складом', { kind: 'skill', source: ['s-1'] }),
        ]),
      ],
    );
    expect(next.map((item) => item.continues)).toEqual([undefined, undefined]);
  });

  it('точное название места важнее похожего', () => {
    const place = (id: string, group: string) =>
      line(id, `Владелец · ${group}`, { kind: 'place', group, source: ['s-1'] });
    const both = [place('l1', 'Ромашка'), place('l2', 'Ромашка Плюс')];
    const next = continueDecisions([both[1]!, both[0]!], [earlier(both)]);
    expect(next.map((item) => item.continues)).toEqual([['p1:l2'], ['p1:l1']]);
  });
});
