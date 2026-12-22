import { describe, expect, it } from 'vitest';
import { readJobPageText, readJobPageTextInTime } from './jobPageText';

const LONG = 'Вы будете вести проекты и отвечать за сроки. '.repeat(8);
const ld = (description: string) =>
  `<script type="application/ld+json">${JSON.stringify({ '@type': 'JobPosting', description })}</script>`;

describe('B886: текст вакансии со страницы сайта компании', () => {
  it('берёт JobPosting из JSON-LD вместе с концом текста', () => {
    const text = readJobPageText(ld(`<h2>Задачи</h2><p>${LONG}</p><ul><li>Конец</li></ul>`));
    expect(text.startsWith('Задачи')).toBe(true);
    expect(text.endsWith('- Конец')).toBe(true);
  });

  it('SuccessFactors: вложенные span не обрывают текст, а слово не режется', () => {
    const text = readJobPageText(
      `<meta itemprop="description" content="Подпись для поиска"><span itemprop="description">` +
        `<span class="jobdescription"><p><span>Cate</span><span>gory</span> lead</p>` +
        `<p>${LONG}</p><p>Конец</p></span></span><span>Подвал</span>`,
    );
    expect(text.startsWith('Category lead')).toBe(true);
    expect(text.endsWith('Конец')).toBe(true);
  });

  it('одно описание, повторённое для узкого и широкого экрана, читается один раз', () => {
    const field = `<span itemprop="description"><p>${LONG}</p></span>`;
    expect(readJobPageText(field + field)).toBe(LONG.trim());
  });

  it('список вакансий, короткая подпись и страница без разметки текста не дают', () => {
    expect(readJobPageText(ld(LONG) + ld(LONG))).toBe('');
    expect(readJobPageText(ld('Инженер — Москва'))).toBe('');
    const field = (text: string) => `<div itemprop="description">${text}</div>`;
    expect(readJobPageText(field(LONG) + field(`Другая вакансия. ${LONG}`))).toBe('');
    expect(readJobPageText(`<main>${LONG}</main>`)).toBe('');
  });

  it('незакрытые теги и сотни полей не замедляют разбор', () => {
    const field = `<div itemprop="description">${LONG}</div>`;
    expect(readJobPageText('<a-a '.repeat(400_000) + field)).toBe(LONG.trim());
    expect(readJobPageText(field.repeat(500))).toBe('');
  });

  it('разбор обрывается по времени, следующая страница читается', () => {
    const slow = (): string => {
      for (;;) /^(a+)+$/.test(`${'a'.repeat(40)}!`);
    };
    expect(readJobPageTextInTime('', slow, 50)).toBe('');
    expect(readJobPageTextInTime(ld(LONG))).toBe(LONG.trim());
    const broken = () => {
      throw new TypeError('сбой разбора');
    };
    expect(() => readJobPageTextInTime('', broken)).toThrow('сбой разбора');
  });
});
