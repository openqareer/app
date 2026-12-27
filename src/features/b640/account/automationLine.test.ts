import { describe, expect, it } from 'vitest';
import { automationLine, type AutomationState } from './dataModel';

const state = (change: Partial<AutomationState>): AutomationState => ({
  enabled: true,
  pausedUntil: null,
  emergencyPaused: false,
  scheduledPosts: 0,
  mandateOutdated: true,
  ...change,
});

describe('B965: строка действий при прежнем согласии на отклики', () => {
  it.each([
    ['согласие действует', { mandateOutdated: false, scheduledPosts: 2 }, 'идут'],
    ['публикаций нет', {}, 'автоотклики ждут обновления согласия'],
    ['публикации ждут своего часа', { scheduledPosts: 2 }, 'публикации идут, автоотклики ждут обновления согласия'],
    ['включены только публикации', { enabled: false, scheduledPosts: 2 }, 'идут'],
  ])('%s', (_name, change, text) => {
    expect(automationLine(state(change))).toEqual({ text, action: 'stop' });
  });

  it('пауза и выключенное состояние важнее согласия', () => {
    expect(automationLine(state({ pausedUntil: '2999-01-01T00:00:00.000Z' })).text).toBe('остановлены');
    expect(automationLine(state({ emergencyPaused: true })).text).toBe('остановлены');
    expect(automationLine(state({ enabled: false })).text).toBe('выключены');
  });
});
