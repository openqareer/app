import React from 'react';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { GuidePage } from './GuidePage';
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
