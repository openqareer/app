import { describe, expect, it } from 'vitest';
import { LOCALIZED_ARTICLES } from '../../guides/localized';
import { LOCALIZABLE_PATHS } from '../../siteLanguages';
import { EN_POSTS } from '.';

const slugs = EN_POSTS.map((post) => post.slug);
const allowed = new Set([...LOCALIZABLE_PATHS, '/blog', '/guides', '/signup']);

describe('B885 English articles', () => {
  it('are registered once each', () => {
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const post of EN_POSTS) expect(LOCALIZED_ARTICLES).toContain(post);
  });

  it.each(EN_POSTS.map((post) => [post.slug, post] as const))('%s is complete', (_slug, post) => {
    expect(post.language).toBe('en');
    expect(post.title.length).toBeGreaterThanOrEqual(35);
    expect(post.title.length).toBeLessThanOrEqual(65);
    expect(post.description.length).toBeGreaterThanOrEqual(120);
    expect(post.description.length).toBeLessThanOrEqual(160);
    expect(post.sections.length).toBeGreaterThanOrEqual(3);
    expect(post.faq.length).toBeGreaterThanOrEqual(3);
    // The first section answers the reader before any product mention.
    expect(post.sections[0]!.action).toBeUndefined();
  });

  it.each(EN_POSTS.map((post) => [post.slug, post] as const))(
    '%s cites listed sources and links only to English pages',
    (_slug, post) => {
      const sourceIds = new Set(post.sources.map((source) => source.id));
      for (const section of post.sections)
        for (const block of section.blocks)
          if (block.kind === 'paragraph')
            for (const id of block.sourceIds ?? []) expect(sourceIds.has(id), id).toBe(true);
      const actions = [post.primaryAction, ...post.sections.flatMap((s) => s.action ?? [])];
      for (const action of actions) expect(allowed.has(action.href), action.href).toBe(true);
      for (const entry of post.related) expect(slugs, entry).toContain(entry);
    },
  );
});
