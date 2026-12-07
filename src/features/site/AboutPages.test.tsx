import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { AboutPage, AuthorPage, authorMaterials } from './AboutPages';
import {
  ABOUT_CAPABILITIES,
  ABOUT_DESCRIPTION,
  ABOUT_LEAD,
  ABOUT_PRINCIPLES,
  ABOUT_TITLE,
  AUTHOR_DESCRIPTION,
  AUTHOR_TITLE,
} from './aboutContent';
import { aboutStructuredData, authorStructuredData } from './aboutStructuredData';
import { AUTHOR_BIO } from '../../../shared/author';
import { BLOG_POSTS } from '../../../shared/blog';
import { GUIDES } from '../../../shared/guides';
import { PUBLIC_FOOTER_COLUMNS } from '../../../shared/publicSiteChrome';

const noop = () => {};
const about = renderToStaticMarkup(<AboutPage onNavigate={noop} />);
const author = renderToStaticMarkup(<AuthorPage onNavigate={noop} />);
const BANNED = /Executive|пробн\S* период|возврат|\d\s?₽|гарантир/iu;

/** Text a reader sees: no scripts, no tags (hrefs of listed articles are not copy). */
function visibleText(html: string): string {
  return html.replace(/<script.*?<\/script>/gsu, '').replace(/<[^>]+>/gu, ' ');
}

function jsonLd(html: string): { '@graph': Array<Record<string, unknown>> } {
  const match = /<script type="application\/ld\+json">(.*?)<\/script>/su.exec(html);
  return JSON.parse((match?.[1] ?? '{}').replace(/\\u003c/gu, '<'));
}

describe('/about', () => {
  it('has the lead, the four sections and the exact bio', () => {
    expect(about).toContain('<h1>О проекте openqareer</h1>');
    expect(about).toContain(ABOUT_LEAD);
    for (const heading of [
      'Что делает сервис',
      'Кто стоит за проектом',
      'Принципы',
      'Контакты и документы',
    ]) {
      expect(about).toContain(heading);
    }
    expect(about).toContain(AUTHOR_BIO);
    expect(ABOUT_CAPABILITIES).toHaveLength(3);
    expect(ABOUT_PRINCIPLES.length).toBeGreaterThanOrEqual(3);
    expect(ABOUT_PRINCIPLES.length).toBeLessThanOrEqual(4);
  });

  it('the author photo has alt, size and lazy loading; links point to LinkedIn and the author page', () => {
    expect(about).toMatch(/<img[^>]*alt="Алексей Денисов, основатель openqareer"/u);
    expect(about).toMatch(/<img[^>]*width="100"[^>]*height="100"/u);
    expect(about).toContain('loading="lazy"');
    expect(about).toContain('href="https://www.linkedin.com/in/alexeydenisov/"');
    expect(about).toContain('href="/authors/alexey-denisov"');
    expect(about).toContain('href="/reports#method"');
    expect(about).toContain('mailto:support@openqareer.com');
    expect(about).toContain('https://t.me/openqareer_bot');
    expect(about).toContain('href="/legal/terms"');
  });

  it('carries no inline styles and none of the banned words', () => {
    for (const html of [about, author]) {
      expect(html).not.toMatch(/ style="/u);
      expect(visibleText(html)).not.toMatch(BANNED);
    }
  });

  it('title is at most 60 characters and the description 120 to 160', () => {
    expect(ABOUT_TITLE.length).toBeLessThanOrEqual(60);
    expect(AUTHOR_TITLE.length).toBeLessThanOrEqual(60);
    for (const text of [ABOUT_DESCRIPTION, AUTHOR_DESCRIPTION]) {
      expect(text.length).toBeGreaterThanOrEqual(120);
      expect(text.length).toBeLessThanOrEqual(160);
    }
  });

  it('JSON-LD has AboutPage, Organization and a Person without private data', () => {
    const graph = jsonLd(about)['@graph'];
    const types = graph.map((node) => node['@type']);
    expect(types).toEqual(expect.arrayContaining(['AboutPage', 'Organization', 'Person']));
    const person = graph.find((node) => node['@type'] === 'Person')!;
    expect(person).toMatchObject({
      name: 'Алексей Денисов',
      jobTitle: 'Основатель',
      sameAs: ['https://www.linkedin.com/in/alexeydenisov/'],
      worksFor: { '@id': 'https://openqareer.com/#org' },
    });
    for (const key of ['telephone', 'email', 'address', 'birthDate']) {
      expect(person).not.toHaveProperty(key);
    }
    const org = graph.find((node) => node['@type'] === 'Organization')!;
    expect(org.sameAs).toEqual(expect.arrayContaining(['https://t.me/openqareer_bot']));
    expect(aboutStructuredData()['@graph']).toBeDefined();
  });

  it('the footer lists «О проекте» in the help column and not the author page', () => {
    const help = PUBLIC_FOOTER_COLUMNS.find((column) => column.title === 'Помощь')!;
    expect(help.links).toContainEqual({ label: 'О проекте', href: '/about' });
    const all = PUBLIC_FOOTER_COLUMNS.flatMap((column) => column.links.map((link) => link.href));
    expect(all).not.toContain('/authors/alexey-denisov');
  });
});

describe('/authors/alexey-denisov', () => {
  it('shows the card and lists every blog post and guide with a date and a link', () => {
    expect(author).toContain(AUTHOR_BIO);
    const { blog, guides } = authorMaterials();
    expect(blog).toHaveLength(BLOG_POSTS.length);
    expect(guides).toHaveLength(GUIDES.length);
    for (const item of [...blog, ...guides]) {
      expect(author).toContain(`href="${item.href}"`);
    }
    expect(author).toMatch(/<time[^>]*dateTime="\d{4}-\d{2}-\d{2}"/u);
    const dates = blog.map((item) => item.publishedAt);
    expect([...dates].sort().reverse()).toEqual(dates);
  });

  it('JSON-LD is a ProfilePage with the same Person', () => {
    const graph = jsonLd(author)['@graph'];
    expect(graph.map((node) => node['@type'])).toEqual(
      expect.arrayContaining(['ProfilePage', 'Person']),
    );
    expect(authorStructuredData()['@graph']).toBeDefined();
    const page = graph.find((node) => node['@type'] === 'ProfilePage')!;
    expect(page.mainEntity).toEqual({
      '@id': 'https://openqareer.com/authors/alexey-denisov#person',
    });
    expect(author).not.toContain('noindex');
  });
});
