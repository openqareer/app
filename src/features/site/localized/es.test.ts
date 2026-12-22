import { describe, expect, it } from 'vitest';
import { ES_CONTENT } from './es';
import { EN_CONTENT } from './en';
import { ES_GUIDE_TEXT } from './esGuideText';

// B874: el español sigue al texto inglés en datos y límites, sin referencias rusas.
const digits = (text: string): string => (text.match(/\d+/gu) ?? []).join(',');

describe('textos en español', () => {
  it('no contienen cirílico ni plataformas rusas', () => {
    const text = JSON.stringify([ES_CONTENT, ES_GUIDE_TEXT.finalText]);
    expect(text).not.toMatch(/[\u0400-\u04FF]/u);
    expect(text).not.toMatch(/hh\.ru|headhunter|Yandex|\bSber\b|Rubel|₽/iu);
  });

  it('repiten en los planes los mismos límites que el inglés', () => {
    for (const id of ['free', 'go', 'pro', 'max'] as const) {
      expect(ES_CONTENT.tiers[id].points.map(digits)).toEqual(
        EN_CONTENT.tiers[id].points.map(digits),
      );
    }
  });

  it('tienen las mismas preguntas y pasos que el original inglés', () => {
    expect(ES_CONTENT.faq.topics.map((topic) => topic.items.length)).toEqual(
      EN_CONTENT.faq.topics.map((topic) => topic.items.length),
    );
    expect(ES_CONTENT.home.steps).toHaveLength(EN_CONTENT.home.steps.length);
    expect(ES_CONTENT.tariffs.payment).toHaveLength(EN_CONTENT.tariffs.payment.length);
  });

  it('no prometen la candidatura automática como disponible', () => {
    const text = JSON.stringify(ES_CONTENT);
    expect(text).toContain('todavía no está disponible');
    expect(ES_CONTENT.tiers.max.points.some((point) => /más adelante/u.test(point))).toBe(true);
  });

  it('tienen título y descripción acotados en cada página', () => {
    for (const page of [
      ES_CONTENT.home,
      ES_CONTENT.tariffs,
      ES_CONTENT.faq,
      ES_CONTENT.support,
      ES_CONTENT.about,
    ]) {
      expect(page.title.length, page.title).toBeLessThanOrEqual(80);
      expect(page.description.length, page.description).toBeLessThanOrEqual(200);
    }
  });
});
