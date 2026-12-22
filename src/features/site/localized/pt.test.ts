import { describe, expect, it } from 'vitest';
import { PT_CONTENT } from './pt';
import { EN_CONTENT } from './en';
import { PT_GUIDE_TEXT } from './ptGuideText';

// B874: o português segue o texto inglês em dados e limites, sem referências russas.
const digits = (text: string): string => (text.match(/\d+/gu) ?? []).join(',');

describe('textos em português do Brasil', () => {
  it('não contêm cirílico nem plataformas russas', () => {
    const text = JSON.stringify([PT_CONTENT, PT_GUIDE_TEXT.finalText]);
    expect(text).not.toMatch(/[\u0400-\u04FF]/u);
    expect(text).not.toMatch(/hh\.ru|headhunter|Yandex|\bSber\b|Rubel|₽/iu);
  });

  it('repetem nos planos os mesmos limites do inglês', () => {
    for (const id of ['free', 'go', 'pro', 'max'] as const) {
      expect(PT_CONTENT.tiers[id].points.map(digits)).toEqual(
        EN_CONTENT.tiers[id].points.map(digits),
      );
    }
  });

  it('têm as mesmas perguntas e etapas do original em inglês', () => {
    expect(PT_CONTENT.faq.topics.map((topic) => topic.items.length)).toEqual(
      EN_CONTENT.faq.topics.map((topic) => topic.items.length),
    );
    expect(PT_CONTENT.home.steps).toHaveLength(EN_CONTENT.home.steps.length);
    expect(PT_CONTENT.tariffs.payment).toHaveLength(EN_CONTENT.tariffs.payment.length);
  });

  it('não prometem candidatura automática como disponível', () => {
    const text = JSON.stringify(PT_CONTENT);
    expect(text).toContain('ainda não está disponível');
    expect(PT_CONTENT.tiers.max.points.some((point) => /mais adiante/u.test(point))).toBe(true);
  });

  it('têm título e descrição limitados em cada página', () => {
    for (const page of [
      PT_CONTENT.home,
      PT_CONTENT.tariffs,
      PT_CONTENT.faq,
      PT_CONTENT.support,
      PT_CONTENT.about,
    ]) {
      expect(page.title.length, page.title).toBeLessThanOrEqual(80);
      expect(page.description.length, page.description).toBeLessThanOrEqual(200);
    }
  });
});
