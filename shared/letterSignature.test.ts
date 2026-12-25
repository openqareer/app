import { describe, expect, it } from 'vitest';
import { signedLetter } from './letterSignature';

describe('подпись письма', () => {
  it('ставит имя последней строкой', () => {
    expect(signedLetter('Здравствуйте!', 'Анна Примерова')).toBe('Здравствуйте!\n\nАнна Примерова');
  });

  it('не задваивает имя', () => {
    const signed = signedLetter('Здравствуйте!', 'Анна Примерова');
    expect(signedLetter(signed, 'Анна Примерова')).toBe(signed);
    expect(signedLetter('Здравствуйте!\nанна примерова\n', 'Анна Примерова')).toBe('Здравствуйте!\nанна примерова\n');
  });

  it('без имени и без текста ничего не дописывает', () => {
    expect(signedLetter('Здравствуйте!', ' ')).toBe('Здравствуйте!');
    expect(signedLetter('Здравствуйте!', undefined)).toBe('Здравствуйте!');
    expect(signedLetter('', 'Анна Примерова')).toBe('');
  });
});
