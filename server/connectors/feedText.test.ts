import { describe, expect, it } from 'vitest';
import { decodeFeedEntities, htmlToFeedText, joinSplitListItems, unwrapCdata } from './feedText';

describe('feed text (B164)', () => {
  it('returns text that carries no CDATA wrapper unchanged', () => {
    expect(unwrapCdata('Senior Engineer')).toBe('Senior Engineer');
    expect(unwrapCdata('<![CDATA[Senior Engineer]]>')).toBe('Senior Engineer');
  });

  it('keeps an escape it does not know as the text the feed wrote', () => {
    expect(decodeFeedEntities('Rock &amp; Roll &unknownentity; end')).toBe(
      'Rock & Roll &unknownentity; end',
    );
  });

  it('drops a numeric escape that names no character instead of throwing', () => {
    expect(decodeFeedEntities('a&#0;b')).toBe('ab');
    expect(decodeFeedEntities('a&#99999999;b')).toBe('ab');
    expect(decodeFeedEntities('a&#xFFFFFFF;b')).toBe('ab');
  });

  it('reads hexadecimal and decimal escapes alike', () => {
    expect(decodeFeedEntities('TypeScript &#x26; React &#8212; remote')).toBe(
      'TypeScript & React — remote',
    );
  });
});

describe('feed HTML turned into readable text (B164)', () => {
  it('reads the markup a feed escapes into its description as text', () => {
    expect(
      htmlToFeedText(
        '<p><strong>About&nbsp;Us</strong></p><p>We build things.<br>Remote&nbsp;first.</p>',
      ),
    ).toBe('About Us\n\nWe build things.\nRemote first.');
  });

  it('keeps safe paragraph and list boundaries for descriptions from HTML feeds', () => {
    expect(
      htmlToFeedText('<p>Responsibilities</p><ul><li>Lead delivery</li><li>Build teams</li></ul>'),
    ).toBe('Responsibilities\n\n- Lead delivery\n- Build teams');
  });

  it('leaves text that carries no markup alone', () => {
    expect(htmlToFeedText('Senior Engineer, remote')).toBe('Senior Engineer, remote');
  });
});

describe('Indeed double escaping and typographic entities', () => {
  it('decodes typographic named entities', () => {
    expect(
      decodeFeedEntities('It&rsquo;s &ldquo;ok&rdquo; &bull; 9&ndash;5 &hellip; a&nbsp;b'),
    ).toBe('It’s “ok” • 9–5 … a b');
  });

  it('decodes an escape that was escaped twice', () => {
    expect(decodeFeedEntities('We&amp;rsquo;re hiring &amp;amp; growing &amp;#8212; now')).toBe(
      'We’re hiring & growing — now',
    );
    expect(htmlToFeedText('<p>We&amp;rsquo;re</p>')).toBe('We’re');
  });
});

describe('markup escaped more than once (B164)', () => {
  it('reads a description a board escaped on the way out', () => {
    expect(
      htmlToFeedText('&lt;p&gt;&lt;strong&gt;THE ROLE&amp;nbsp;&lt;/strong&gt;Build.&lt;/p&gt;'),
    ).toBe('THE ROLE Build.');
  });

  it('stops after two passes rather than eating text that mentions a tag', () => {
    expect(htmlToFeedText('Write &amp;lt;p&amp;gt; to show a paragraph tag')).toBe(
      'Write <p> to show a paragraph tag',
    );
  });
});

describe('htmlToFeedText: пункты с абзацем внутри', () => {
  it('держит текст на строке маркера и не оставляет пустых пунктов', () => {
    const html =
      '<p>Чем предстоит заниматься</p><ul> <li> <p>Разобраться.</p> </li> <li> <p>Обеспечить.</p> </li> <li></li> </ul><p>Итог</p>';
    expect(htmlToFeedText(html)).toBe(
      'Чем предстоит заниматься\n\n- Разобраться.\n\n- Обеспечить.\n\nИтог',
    );
  });

  it('вложенный список не оставляет пустого маркера', () => {
    expect(htmlToFeedText('<ul><li><ul><li>Первый</li></ul></li></ul>')).toBe('- Первый');
  });
});

/** B869: до 25.11 маркер пункта сохранялся отдельным абзацем — на hh таких вакансий 48 тыс. */
describe('list items stored apart from their text (B869)', () => {
  it('puts the text of an item back on the marker line', () => {
    const stored =
      'Обязанности:\n-\n\nОперационное управление;\n\n-\n\nКонтроль задач.\n\nТребования:\n-\n\nОпыт от 3 лет.';
    expect(joinSplitListItems(stored)).toBe(
      'Обязанности:\n- Операционное управление;\n\n- Контроль задач.\n\nТребования:\n- Опыт от 3 лет.',
    );
  });

  it('drops an empty item before a heading and at the end of the text', () => {
    expect(joinSplitListItems('- Отпуск.\n-\n\nТребования:\n- Опыт.\n-')).toBe(
      '- Отпуск.\n\nТребования:\n- Опыт.',
    );
  });

  it('takes linear time on a long run of blanks after a marker', () => {
    const hostile = `Задачи:${'\n-'.concat(' '.repeat(50_000), 'x').repeat(4)}`;
    const started = performance.now();
    joinSplitListItems(hostile);
    expect(performance.now() - started).toBeLessThan(1_000);
  });

  it('keeps a text whose items are whole', () => {
    const whole = 'Условия:\n- Оформление по ТК РФ;\n- ДМС.\n\nОклад - по договорённости.';
    expect(joinSplitListItems(whole)).toBe(whole);
  });
});

it('страница из одних «<» разбирается быстро (B911)', () => {
  const page = '<'.repeat(100_000);
  const startedAt = performance.now();
  htmlToFeedText(page);
  htmlToFeedText('<p'.repeat(50_000));
  htmlToFeedText('<li '.repeat(25_000));
  htmlToFeedText('<script '.repeat(12_000));
  htmlToFeedText('<script>'.repeat(20_000));
  expect(performance.now() - startedAt).toBeLessThan(1_000);
});

it('script и style убираются вместе с содержимым (B911)', () => {
  expect(
    htmlToFeedText('a<style>p{}</style>b<script type="x">var i = "<p>";</script>c<script>d'),
  ).toBe('a b c d');
});

it('угловая скобка в тексте не съедает слова до следующего тега (B911)', () => {
  expect(htmlToFeedText('опыт < 3 лет <b>офис</b>')).toBe('опыт < 3 лет офис');
});
