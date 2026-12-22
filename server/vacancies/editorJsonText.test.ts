import { describe, expect, it } from 'vitest';
import { editorJsonText } from './editorJsonText';

const block = (text: string, type = 'unstyled') => ({
  key: 'k',
  text,
  type,
  depth: 0,
  inlineStyleRanges: [],
  entityRanges: [],
  data: {},
});

const posting = JSON.stringify({
  blocks: [
    block('О роли', 'header-two'),
    block('Вы ведёте контент "Growth" от идеи до публикации.'),
    block(''),
    block('пишете статьи', 'unordered-list-item'),
    block('ведёте рассылку', 'unordered-list-item'),
    block('Этапы:'),
    block('звонок', 'ordered-list-item'),
    block('задание', 'ordered-list-item'),
  ],
  entityMap: {},
});

describe('B891: описание в виде JSON редактора', () => {
  it('разбирается в абзацы и списки', () => {
    expect(editorJsonText(posting)).toBe(
      [
        'О роли',
        '',
        'Вы ведёте контент "Growth" от идеи до публикации.',
        '',
        '• пишете статьи',
        '• ведёте рассылку',
        '',
        'Этапы:',
        '',
        '1. звонок',
        '2. задание',
      ].join('\n'),
    );
  });

  it('обрезанная выжимка тоже читается', () => {
    expect(editorJsonText(posting.slice(0, posting.indexOf('ведёте рассылку') + 6))).toBe(
      'О роли\n\nВы ведёте контент "Growth" от идеи до публикации.\n\n• пишете статьи',
    );
  });

  it('обычный текст и чужой JSON не трогает', () => {
    expect(editorJsonText('Обычное описание вакансии.')).toBeUndefined();
    expect(editorJsonText('{"name":"Vacancy"}')).toBeUndefined();
    expect(editorJsonText('{"blocks":[]}')).toBeUndefined();
  });
});
