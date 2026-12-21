import { describe, expect, it } from 'vitest';
import { LOCALIZED_ARTICLES, localizedArticlePath } from '../guides/localized';
import { LOCALIZABLE_PATHS, localizedPath, siteLanguage } from '../siteLanguages';

const allowed = new Set([...LOCALIZABLE_PATHS, '/blog', '/guides', '/signup']);
const cases = LOCALIZED_ARTICLES.map((post) => [localizedArticlePath(post), post] as const);

describe('B885 articles in other languages', () => {
  it('have unique addresses', () => {
    const paths = cases.map(([path]) => path);
    expect(new Set(paths).size).toBe(paths.length);
  });

  it.each(cases)('%s is complete', (_path, post) => {
    expect(post.title.length).toBeGreaterThanOrEqual(35);
    expect(post.title.length).toBeLessThanOrEqual(65);
    expect(post.description.length).toBeGreaterThanOrEqual(120);
    expect(post.description.length).toBeLessThanOrEqual(160);
    expect(post.sections.length).toBeGreaterThanOrEqual(3);
    expect(post.faq.length).toBeGreaterThanOrEqual(3);
    // The first section answers the reader before any product mention.
    expect(post.sections[0]!.action).toBeUndefined();
  });

  it.each(cases)('%s cites listed sources and links within its language', (_path, post) => {
    const sourceIds = new Set(post.sources.map((source) => source.id));
    for (const section of post.sections)
      for (const block of section.blocks)
        if (block.kind === 'paragraph')
          for (const id of block.sourceIds ?? []) expect(sourceIds.has(id), id).toBe(true);
    const actions = [post.primaryAction, ...post.sections.flatMap((s) => s.action ?? [])];
    for (const action of actions) expect(allowed.has(action.href), action.href).toBe(true);
    const siblings = LOCALIZED_ARTICLES.filter((item) => item.language === post.language);
    for (const entry of post.related)
      expect(
        siblings.map((item) => item.slug),
        entry,
      ).toContain(entry);
    // Links in the text carry the language prefix and lead to pages that exist in it.
    const pages = new Set([
      '/signup',
      ...siteLanguage(post.language).translatedPaths.map((path) =>
        localizedPath(path, post.language),
      ),
      ...siblings.map(localizedArticlePath),
    ]);
    for (const block of post.sections.flatMap((section) => section.blocks))
      if (block.kind === 'links')
        for (const link of block.items) expect(pages.has(link.href), link.href).toBe(true);
  });
});
