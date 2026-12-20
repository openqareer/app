import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { LEGAL_DOC_SLUGS } from '../../../shared/legalRegistry';
import { EN_CONTENT } from '../site/localized/en';
import { LEGAL_CONTENT, LEGAL_OPERATOR, type LegalBlock, type LegalSection } from './legalContent';
import { LEGAL_CONTENT_EN, LEGAL_META_EN } from './legalContentEn';

function shape(sections: readonly LegalSection[]): string[] {
  return sections.map((section) =>
    [headingNumber(section.heading), ...section.blocks.map(blockShape)].join('|'),
  );
}

/** The section number (`5а` with a Russian letter counts as `5a`); an unnumbered heading is `-`. */
function headingNumber(heading: string): string {
  const first = heading.split(' ')[0] ?? '';
  return /^\d/.test(first) ? first.replace('а', 'a') : '-';
}

function blockShape(block: LegalBlock): string {
  if (block.kind === 'paragraph') return 'p';
  if (block.kind === 'list') return `l${block.items.length}`;
  return `t${block.rows.length}`;
}

function flatText(sections: readonly LegalSection[]): string {
  return sections
    .flatMap((section) => [
      section.heading,
      ...section.blocks.flatMap((block) =>
        block.kind === 'paragraph'
          ? [block.text]
          : block.kind === 'list'
            ? block.items
            : [...block.head, ...block.rows.flat()],
      ),
    ])
    .join('\n');
}

const matches = (text: string, pattern: RegExp): string[] =>
  [...new Set(text.match(pattern) ?? [])].sort();

describe('English legal pack follows the Russian one', () => {
  it.each(LEGAL_DOC_SLUGS)(
    '%s has the same sections, blocks, list items and table rows',
    (slug) => {
      expect(shape(LEGAL_CONTENT_EN[slug])).toEqual(shape(LEGAL_CONTENT[slug]));
    },
  );

  it.each(LEGAL_DOC_SLUGS)('%s keeps the same dates, numbers and email', (slug) => {
    const ru = flatText(LEGAL_CONTENT[slug]);
    const en = flatText(LEGAL_CONTENT_EN[slug]);
    for (const pattern of [/\d{2}\.\d{2}\.\d{4}/g, /\d{2}-\d{2}-\d{6}/g, /[\w.]+@[\w.]+\.\w+/g]) {
      expect(matches(en, pattern)).toEqual(matches(ru, pattern));
    }
    expect(matches(en, /\b\d{10,15}\b/g)).toEqual(matches(ru, /\b\d{10,15}\b/g));
  });

  it('names the operator by the same registered numbers', () => {
    const terms = flatText(LEGAL_CONTENT_EN.terms);
    expect(terms).toContain(LEGAL_OPERATOR.inn);
    expect(terms).toContain(LEGAL_OPERATOR.ogrnip);
    expect(flatText(LEGAL_CONTENT_EN.privacy)).toContain(LEGAL_OPERATOR.registryNumber);
    expect(flatText(LEGAL_CONTENT_EN.consent)).toContain(LEGAL_OPERATOR.address);
  });

  it('carries the 1.11 changes: price currency, cookies, no Google counter', () => {
    expect(flatText(LEGAL_CONTENT_EN.terms)).toContain('shown in the currency of your region');
    const privacy = flatText(LEGAL_CONTENT_EN.privacy);
    expect(privacy).toContain('A technical cookie is used to show prices in your currency.');
    expect(privacy).toContain('A technical cookie is used to remember the site language.');
    expect(privacy).not.toContain('for Google, also');
    expect(flatText(LEGAL_CONTENT_EN.consent)).not.toContain('for Google, also');
  });

  it('holds no drafting notes and no Russian-only marks', () => {
    const all = LEGAL_DOC_SLUGS.map((slug) => flatText(LEGAL_CONTENT_EN[slug])).join('\n');
    expect(all).not.toMatch(/draft|owner|in Russian/i);
    expect(JSON.stringify(EN_CONTENT.chrome)).not.toContain('in Russian');
  });

  it('calls the buttons what the English interface calls them', () => {
    const banner = readFileSync('public/assets/oq-analytics-7.js', 'utf8');
    const privacy = flatText(LEGAL_CONTENT_EN.privacy);
    for (const label of ['Accept', 'Decline', 'Cookie settings', 'Statistics in your account']) {
      expect(banner + JSON.stringify(EN_CONTENT.chrome)).toContain(label);
      expect(privacy).toContain(`“${label}”`.replace(/[“”]/g, '"'));
    }
    expect(privacy).toContain('"Relocation"');
  });

  it('has a title and description for every document', () => {
    for (const slug of LEGAL_DOC_SLUGS) {
      expect(LEGAL_META_EN[slug].title.length).toBeGreaterThan(5);
      expect(LEGAL_META_EN[slug].description.length).toBeGreaterThan(40);
    }
  });
});
