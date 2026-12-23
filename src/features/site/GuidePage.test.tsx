import React from 'react';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { GuidePage } from './GuidePage';
import { GuideTextContext, guideSignupHref } from './guideText';
import { EN_GUIDE_TEXT } from './localized/enGuideText';
import { EN_FOLLOW_UP_EMAIL } from '../../../shared/blog/en/followUpEmail';
import { BLOG_POSTS } from '../../../shared/blog';

const css = readFileSync(new URL('./guides.css', import.meta.url), 'utf8');

describe('letter samples keep their lines (B895)', () => {
  it('renders the line breaks of a sample and tells the browser to show them', () => {
    const letter = BLOG_POSTS.find((post) => post.slug === 'resignation-letter');
    if (!letter) throw new Error('resignation-letter is missing');
    const html = renderToStaticMarkup(<GuidePage guide={letter} />);

    expect(html).toContain(
      '<p>Генеральному директору [название организации]\n[ФИО руководителя]\nот [должность, ФИО]</p>',
    );
    const rule = /\.oq-guide-example blockquote p \{([^}]*)\}/u.exec(css)?.[1];
    expect(rule).toMatch(/white-space:\s*pre-wrap;/u);
  });
});

/** Адреса всех кнопок регистрации на странице: главная, в разделах и финальная. */
function signupHrefs(html: string): string[] {
  return [...html.matchAll(/href="([^"]*\/signup[^"]*)"/gu)].map((match) => match[1] ?? '');
}

describe('signup buttons keep the language of the article (B892)', () => {
  it('leads an English article to the English signup', () => {
    const hrefs = signupHrefs(
      renderToStaticMarkup(
        <GuideTextContext.Provider value={EN_GUIDE_TEXT}>
          <GuidePage guide={EN_FOLLOW_UP_EMAIL} />
        </GuideTextContext.Provider>,
      ),
    );
    const cards = EN_FOLLOW_UP_EMAIL.sections.filter((section) => section.action).length;

    expect(hrefs).toHaveLength(cards + 2);
    expect(new Set(hrefs)).toEqual(new Set(['/en/signup?from=guide']));
  });

  it('keeps a Russian article on the Russian signup', () => {
    const post = BLOG_POSTS.find((row) => row.primaryAction.href === '/signup');
    if (!post) throw new Error('no Russian post leads to signup');
    const hrefs = signupHrefs(renderToStaticMarkup(<GuidePage guide={post} />));

    expect(hrefs.length).toBeGreaterThanOrEqual(2);
    expect(new Set(hrefs)).toEqual(new Set(['/signup?from=guide']));
  });

  it.each(['es', 'pt-br', 'fr'])('sends %s articles to their own signup', (code) => {
    expect(guideSignupHref(code)).toBe(`/${code}/signup?from=guide`);
  });

  it('leaves a language without auth pages on the Russian signup', () => {
    expect(guideSignupHref('it')).toBe('/signup?from=guide');
  });

  it('sends German articles to the German signup', () => {
    expect(guideSignupHref('de')).toBe('/de/signup?from=guide');
  });
});
