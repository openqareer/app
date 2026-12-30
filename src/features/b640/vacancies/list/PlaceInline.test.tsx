import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PlaceInline } from './PlaceInline';

const html = (place: string, format: string) =>
  renderToStaticMarkup(<PlaceInline place={place} format={format} />);

describe('место и формат в строке на 390', () => {
  it('нет ни города, ни формата — нет и элемента с точкой', () => {
    expect(html('', '')).toBe('');
  });

  it('без города остаётся один формат, без второй точки', () => {
    expect(html('', 'на месте')).toBe('<span class="vt-geo-u">на месте</span>');
  });

  it('город и формат стоят рядом, формат удалёнки не повторяется', () => {
    expect(html('Казань', 'гибрид')).toContain('Казань<small class="vt-fmt-u">гибрид</small>');
    expect(html('Удалённо · везде', 'Удалённо')).not.toContain('small');
  });
});
