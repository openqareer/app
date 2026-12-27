import { describe, expect, it } from 'vitest';
import type { UnifiedVacancy } from '../../domain/unifiedVacancy';
import { packCard, unpackCard, unpackCards } from './packedCards';

const card = (id: number): UnifiedVacancy =>
  ({
    id: `acme:${id}`,
    title: `Инженер ${id}`,
    location: undefined,
    skills: [],
    publishedAt: '2026-11-01T00:00:00.000Z',
    fullDescription: '<p>Python и SQL</p>'.repeat(200),
  }) as unknown as UnifiedVacancy;

describe('packedCards', () => {
  it('отдаёт ту же карточку, с датой и пустыми полями, в своём буфере', () => {
    const packed = packCard(card(1));

    expect(unpackCard(packed)).toStrictEqual(card(1));
    expect(packed.buffer.byteLength).toBe(packed.byteLength);
  });

  it('большая доска распаковывается порциями, порядок сохраняется', async () => {
    const packed = Array.from({ length: 20_000 }, (_, id) => packCard(card(id)));
    let last = performance.now();
    let longest = 0;
    let turns = 0;
    let running = true;
    const beat = () => {
      const now = performance.now();
      longest = Math.max(longest, now - last);
      last = now;
      turns += 1;
      if (running) setImmediate(beat);
    };
    setImmediate(beat);

    const cards = await unpackCards(packed);
    running = false;

    expect(cards.map((item) => item.id)).toEqual(packed.map((_, id) => `acme:${id}`));
    expect(turns).toBeGreaterThan(1);
    console.info(JSON.stringify({ unpackLongestStopMs: Math.round(longest), turns }));
  });
});
