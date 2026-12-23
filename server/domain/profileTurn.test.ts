import { describe, expect, it } from 'vitest';
import { LOOKALIKE_STORIES, REQUESTS } from '../../scripts/profile-package-evals/requests';
import { STORIES } from '../../scripts/profile-package-evals/stories';
import { selectCoachPhase } from '../orchestration/coachPhaseRouter';
import { isPastedVacancy, tellsAboutSelf } from './profilePackageTrigger';

const phaseOf = (content: string) => selectCoachPhase({ content, previousPhase: null });

describe('что собирается в пакет', () => {
  it.each(STORIES)('рассказ $id', ({ story }) => {
    expect(tellsAboutSelf(story)).toBe(true);
  });

  it.each(LOOKALIKE_STORIES)('$id: рассказ, а не вакансия', ({ text }) => {
    expect(isPastedVacancy(text)).toBe(false);
    expect(tellsAboutSelf(text)).toBe(true);
  });

  it.each(REQUESTS.filter(({ collects }) => collects))('$id: факт рядом с просьбой', ({ text }) => {
    expect(tellsAboutSelf(text)).toBe(true);
  });

  it('вежливость, вопрос и чужая вакансия не собираются', () => {
    expect(tellsAboutSelf('Спасибо')).toBe(false);
    expect(tellsAboutSelf('Какие вакансии посмотреть?')).toBe(false);
    const pasted = REQUESTS.filter(({ id }) => id.includes('pasted'));
    expect(pasted).toHaveLength(4);
    for (const { text } of pasted) expect(tellsAboutSelf(text)).toBe(false);
  });
});

describe('раздел разговора', () => {
  it.each(REQUESTS.filter(({ phase }) => phase))('$id: письмо и вакансия', ({ text, phase }) => {
    expect(phaseOf(text)).toBe(phase);
  });

  it('«обязанности» и «требования» в рассказе не уводят в раздел отклика', () => {
    const phases = LOOKALIKE_STORIES.slice(0, 2).map(({ text }) => phaseOf(text));
    expect(phases).toEqual(['discovery', 'resume']);
  });

  it('длинный рассказ со словом «отклик» остаётся разговором о профиле', () => {
    const story = STORIES.find(({ id }) => id === 'founder-two-products')!.story;
    expect(phaseOf(`${story} Сервис ведёт человека от резюме до отклика.`)).toBe('resume');
  });
});
