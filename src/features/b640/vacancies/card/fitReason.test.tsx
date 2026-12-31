// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { VacancyFitGateName, VacancyFitView } from '../../../../../shared/vacancyFit';
import { mount } from '../../kit/testDom';
import { ownNoScoreReason } from '../list/ownNoScore';
import { FitCard } from './desktop/FitCard';
import { FitBlock } from './FitBlock';
import { fitBlockState } from './fitRows';

const FEW = 'Мало требований для расчёта';
const COMPARE = 'Сравните текст с опытом сами.';

function unscored(closed: VacancyFitGateName | null): VacancyFitView {
  return {
    state: 'ready',
    requirements: [],
    result: {
      status: closed ? 'blocked' : 'unknown',
      reason: closed ? 'blocked_gate' : 'too_few_skills',
      coveragePercent: null,
      coverage: { matched: 0, total: 0, unknown: 0 },
      gates: closed ? { [closed]: { status: 'blocked', reason: 'x' } } : {},
      assessments: [],
    },
  } as unknown as VacancyFitView;
}

function cardText(view: VacancyFitView): string {
  const card = mount(<FitCard fit={{ view, failed: false, retry: vi.fn() }} vacancyId="v" />);
  const text = card.container.textContent ?? '';
  card.unmount();
  return text;
}

function blockText(view: VacancyFitView): string {
  const state = fitBlockState(view, false);
  const block = mount(<FitBlock state={state} view={view} onRetry={vi.fn()} />);
  const text = block.container.textContent ?? '';
  block.unmount();
  return text;
}

beforeEach(() => {
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
});

describe('карточка без процента называет настоящую причину (прод 31.12)', () => {
  it.each([
    ['region', 'Регион вакансии не входит в ваши условия поиска'],
    ['level', 'Уровень вакансии не входит в ваши условия поиска'],
  ] as const)('%s: тот же текст, что в строке своей вакансии', (gate, text) => {
    const view = unscored(gate);
    expect(ownNoScoreReason(view)).toBe(text);
    expect(cardText(view)).toBe(text);
    expect(blockText(view)).toBe(text);
  });

  it('мало требований: прежняя надпись', () => {
    const view = unscored(null);
    expect(ownNoScoreReason(view)).toBe(FEW);
    expect(cardText(view)).toBe(FEW + COMPARE);
    expect(blockText(view)).toBe(FEW);
  });

  it('требований в тексте нет: закрытое условие старого расчёта их не подменяет', () => {
    const view = { ...unscored('region'), state: 'no_requirements' } as VacancyFitView;
    expect(cardText(view)).toBe(FEW + COMPARE);
  });
});
