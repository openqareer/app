// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createTranslator, setTranslatorSource } from '../../../../../shared/i18n/t';
import { mount, type Mounted } from '../../kit/testDom';
import { useExpectation } from './useDetailFacts';

vi.mock('../../../coach/coachApi', () => ({
  getDecisionProfile: async () => ({ salaryFloor: 300_000 }),
}));

let view: Mounted | null = null;
afterEach(() => {
  view?.unmount();
  setTranslatorSource(null);
});

function Probe() {
  return <i>{JSON.stringify(useExpectation() ?? null)}</i>;
}

describe('B845: ожидания без валюты в раскрытой строке', () => {
  it('остаются рублями и вне русского интерфейса', async () => {
    const translator = createTranslator('en');
    setTranslatorSource(() => translator);
    view = mount(<Probe />);
    await act(async () => undefined);
    expect(view.container.textContent).toBe('{"amount":300000,"currency":"RUB"}');
  });
});
