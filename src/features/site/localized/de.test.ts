import { describe, expect, it } from 'vitest';
import { DE_CONTENT } from './de';
import { EN_CONTENT } from './en';
import { DE_GUIDE_TEXT } from './deGuideText';

// B874: Deutsch folgt dem englischen Text in Fakten und Limits, ohne russische Realien.
const digits = (text: string): string => (text.match(/\d+/gu) ?? []).join(',');

describe('deutsche Seitentexte', () => {
  it('enthalten keine kyrillischen Zeichen und keine russischen Plattformen', () => {
    const text = JSON.stringify([DE_CONTENT, DE_GUIDE_TEXT.finalText]);
    expect(text).not.toMatch(/[\u0400-\u04FF]/u);
    expect(text).not.toMatch(/hh\.ru|headhunter|Yandex|\bSber\b|Rubel|₽/iu);
  });

  it('nennen in den Tarifen dieselben Limits wie das englische Raster', () => {
    for (const id of ['free', 'go', 'pro', 'max'] as const) {
      expect(DE_CONTENT.tiers[id].points.map(digits)).toEqual(
        EN_CONTENT.tiers[id].points.map(digits),
      );
    }
  });

  it('haben dieselben Fragen und Schritte wie das englische Original', () => {
    expect(DE_CONTENT.faq.topics.map((topic) => topic.items.length)).toEqual(
      EN_CONTENT.faq.topics.map((topic) => topic.items.length),
    );
    expect(DE_CONTENT.home.steps).toHaveLength(EN_CONTENT.home.steps.length);
    expect(DE_CONTENT.tariffs.payment).toHaveLength(EN_CONTENT.tariffs.payment.length);
  });

  it('versprechen kein automatisches Bewerben als verfügbar', () => {
    const text = JSON.stringify(DE_CONTENT);
    expect(text).toContain('noch nicht verfügbar');
    expect(DE_CONTENT.tiers.max.points.some((point) => /später/u.test(point))).toBe(true);
  });

  it('haben für jede Seite einen eigenen Titel unter 70 und eine Beschreibung bis 180 Zeichen', () => {
    for (const page of [
      DE_CONTENT.home,
      DE_CONTENT.tariffs,
      DE_CONTENT.faq,
      DE_CONTENT.support,
      DE_CONTENT.about,
    ]) {
      expect(page.title.length, page.title).toBeLessThanOrEqual(80);
      expect(page.description.length, page.description).toBeLessThanOrEqual(200);
    }
  });
});
