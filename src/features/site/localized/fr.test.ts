import { describe, expect, it } from 'vitest';
import { FR_CONTENT } from './fr';
import { EN_CONTENT } from './en';
import { FR_GUIDE_TEXT } from './frGuideText';

// B874 : le français suit le texte anglais pour les faits et les limites, sans références russes.
const digits = (text: string): string => (text.match(/\d+/gu) ?? []).join(',');

describe('textes en français', () => {
  it('ne contiennent ni cyrillique ni plateformes russes', () => {
    const text = JSON.stringify([FR_CONTENT, FR_GUIDE_TEXT.finalText]);
    expect(text).not.toMatch(/[\u0400-\u04FF]/u);
    expect(text).not.toMatch(/hh\.ru|headhunter|Yandex|\bSber\b|Rubel|₽/iu);
  });

  it('reprennent les mêmes limites que la grille anglaise', () => {
    for (const id of ['free', 'go', 'pro', 'max'] as const) {
      expect(FR_CONTENT.tiers[id].points.map(digits)).toEqual(
        EN_CONTENT.tiers[id].points.map(digits),
      );
    }
  });

  it('ont les mêmes questions et étapes que l’original anglais', () => {
    expect(FR_CONTENT.faq.topics.map((topic) => topic.items.length)).toEqual(
      EN_CONTENT.faq.topics.map((topic) => topic.items.length),
    );
    expect(FR_CONTENT.home.steps).toHaveLength(EN_CONTENT.home.steps.length);
    expect(FR_CONTENT.tariffs.payment).toHaveLength(EN_CONTENT.tariffs.payment.length);
  });

  it('ne promettent pas la candidature automatique comme disponible', () => {
    const text = JSON.stringify(FR_CONTENT);
    expect(text).toContain('n’est pas encore disponible');
    expect(FR_CONTENT.tiers.max.points.some((point) => /plus tard/u.test(point))).toBe(true);
  });

  it('ont un titre et une description bornés sur chaque page', () => {
    for (const page of [
      FR_CONTENT.home,
      FR_CONTENT.tariffs,
      FR_CONTENT.faq,
      FR_CONTENT.support,
      FR_CONTENT.about,
    ]) {
      expect(page.title.length, page.title).toBeLessThanOrEqual(80);
      expect(page.description.length, page.description).toBeLessThanOrEqual(200);
    }
  });
});
