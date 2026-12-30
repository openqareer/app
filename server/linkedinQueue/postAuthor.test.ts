import { describe, expect, it } from 'vitest';
import { authorResolver, postVanity } from './postAuthor';

const contact = {
  linkedinUrl: 'https://www.linkedin.com/in/Pavel-Kim/',
  fullName: 'Павел Ким',
  roleTitle: 'CTO',
  companyName: 'Гринкод',
};

describe('B876: автор поста по адресу и своим связям', () => {
  it('берёт имя профиля из адреса /posts/<имя>_…', () => {
    expect(postVanity('https://www.linkedin.com/posts/pavel-kim_releases-activity-7-ab')).toBe('pavel-kim');
    expect(postVanity('https://ru.linkedin.com/posts/%D0%B8%D0%B2%D0%B0%D0%BD_x')).toBe('иван');
  });

  it('из прочих адресов имя не берёт', () => {
    for (const url of [
      null,
      'https://www.linkedin.com/feed/update/urn:li:activity:7000000000000000001/',
      'https://www.linkedin.com/posts/',
      'не адрес',
    ])
      expect(postVanity(url)).toBeNull();
  });

  it('находит связь без учёта регистра и хвостовой черты', () => {
    const authorOf = authorResolver([contact]);
    expect(authorOf('https://www.linkedin.com/posts/pavel-kim_x')).toEqual({
      name: 'Павел Ким',
      roleTitle: 'CTO',
      companyName: 'Гринкод',
    });
  });

  it('нет совпадения, нет адреса профиля или имени — автора нет', () => {
    const authorOf = authorResolver([
      { ...contact, linkedinUrl: null },
      { ...contact, linkedinUrl: 'https://www.linkedin.com/in/empty', fullName: '  ' },
    ]);
    expect(authorOf('https://www.linkedin.com/posts/pavel-kim_x')).toBeNull();
    expect(authorOf('https://www.linkedin.com/posts/empty_x')).toBeNull();
    expect(authorOf(null)).toBeNull();
  });
});
