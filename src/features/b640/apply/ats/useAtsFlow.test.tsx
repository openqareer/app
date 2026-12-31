// @vitest-environment jsdom
import { act, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mount, type Mounted } from '../../kit/testDom';
import type { AtsFlowInput } from './useAtsFlow';

const apply = vi.hoisted(() => ({ useAtsApply: vi.fn() }));
vi.mock('./useAtsApply', () => apply);
vi.mock('../../../../services/desktop/desktopBridge', () => ({ isTauriEnvironment: () => true }));

const { useAtsFlow } = await import('./useAtsFlow');

const letter = (saved: boolean) =>
  ({
    approval: { saved: saved ? { applicationId: 'a1' } : null },
    draft: { text: 'Hello' },
  }) as never;
const base = {
  target: { vacancyId: 'v1', application: null },
  destination: null,
  head: { title: 'VP', company: 'Acme', url: 'https://boards.greenhouse.io/acme/jobs/1' },
  sourceType: 'greenhouse',
  manual: null,
  queue: async () => true,
  held: false,
  declined: false,
  setStep: () => undefined,
  questionnaire: { form: null },
} as unknown as AtsFlowInput;

type Shown = Pick<AtsFlowInput, 'step' | 'letter'>;
let show: (next: Shown) => void;
let flow: ReturnType<typeof useAtsFlow>;
function Host(first: Shown) {
  const [shown, setShown] = useState(first);
  show = setShown;
  flow = useAtsFlow({ ...base, ...shown });
  return null;
}
const wanted = () => apply.useAtsApply.mock.lastCall?.[0].wanted as boolean;

let view: Mounted;
beforeEach(() => apply.useAtsApply.mockReturnValue({ state: { kind: 'reading' } }));
afterEach(() => view.unmount());

describe('форма работодателя читается, пока «Отправка» на экране', () => {
  it('письмо одобрили после «К письму»: карточка отправки осталась, форма читается', () => {
    view = mount(<Host step="send" letter={letter(false)} />);
    expect(wanted()).toBe(false);
    act(() => show({ step: 'letter', letter: letter(false) }));
    expect(wanted()).toBe(false);
    expect(flow.reads).toBe(false);
    act(() => show({ step: 'letter', letter: letter(true) }));
    expect(wanted()).toBe(true);
    expect(flow.reads).toBe(true);
  });

  it('«Отправку» не открывали: одобренное письмо само форму не читает', () => {
    view = mount(<Host step="letter" letter={letter(true)} />);
    expect(wanted()).toBe(false);
    expect(flow.reads).toBe(false);
  });
});
