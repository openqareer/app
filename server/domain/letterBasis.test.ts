import { describe, expect, it } from 'vitest';
import { basisHolds, letterBasis, lineKey, type LetterSource } from './letterBasis';

const PLACE = '## Директор по эксплуатации | Энергосервис | 2019 — 2022';
const GROWTH = '- Выручка выросла с 200 до 920 млн';
const OTHER = '- Настроил мониторинг серверов';

function source(lines: readonly string[], over: Partial<LetterSource> = {}): LetterSource {
  return {
    profile: 'p',
    mark: lines.join(),
    name: 'n',
    vacancy: 'v',
    conditions: ['Дубай', 'Москва'],
    lines,
    lineKeys: new Set(lines.map(lineKey)),
    statements: new Map([['m1', 'Веду переговоры']]),
    employers: ['Энергосервис'],
    ...over,
  };
}

const profile = [PLACE, GROWTH, OTHER, 'Веду переговоры'];
const basisOf = (body: string, usedEvidenceIds: string[] = []) =>
  letterBasis(source(profile), { body, usedEvidenceIds }, []);
const letter = 'В Энергосервис поднял выручку до 920 млн. Готов к переезду: Дубай.';

describe('основа письма (B952)', () => {
  it('держится, пока на месте названное место, число и условие; остальное может меняться', () => {
    const basis = basisOf(letter);
    expect(basisHolds(basis, source([PLACE, GROWTH, 'Новый факт'], { conditions: ['Дубай'] }))).toBe(true);
  });

  it.each([
    ['число', source([PLACE, '- Выручка выросла с 200 до 700 млн'])],
    ['место работы', source(['## Директор по эксплуатации | Энергосервис | 2019 — 2021', GROWTH])],
    ['условие поиска', source(profile, { conditions: ['Москва'] })],
    ['имя', source(profile, { name: 'другое' })],
    ['вакансия', source(profile, { vacancy: 'другая' })],
  ])('изменилось: %s — письмо собирается заново', (_what, now) => {
    expect(basisHolds(basisOf(letter), now)).toBe(false);
  });

  it('английское письмо по русскому профилю: слова не сверить, поэтому основа — все прежние факты и условия', () => {
    const basis = basisOf('At Energoservis I led operations.');
    expect(basisHolds(basis, source([...profile, 'Новый факт']))).toBe(true);
    expect(basisHolds(basis, source([GROWTH, OTHER, 'Веду переговоры']))).toBe(false);
    expect(basisHolds(basis, source([PLACE, GROWTH, 'Веду переговоры']))).toBe(false);
    expect(basisHolds(basis, source(profile, { conditions: ['Москва'] }))).toBe(false);
  });

  it('условие в другой форме слова — тоже основа', () => {
    const ready = source(profile, { conditions: ['Готов к переезду'] });
    const basis = letterBasis(ready, { body: 'Рассмотрю переезд.', usedEvidenceIds: [] }, []);
    expect(basisHolds(basis, ready)).toBe(true);
    expect(basisHolds(basis, source(profile, { conditions: [] }))).toBe(false);
  });

  it('пересказанный без чисел факт и факт, на который письмо ссылается, тоже основа', () => {
    const retold = basisOf('Настроил мониторинг наших серверов.');
    expect(basisHolds(retold, source([PLACE, GROWTH]))).toBe(false);
    const cited = basisOf('Добрый день.', ['m1']);
    expect(basisHolds(cited, source([PLACE]))).toBe(false);
  });
});
