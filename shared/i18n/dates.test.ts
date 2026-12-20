import { afterEach, describe, expect, it } from 'vitest';
import { clockTime } from './dates';
import { createTranslator, setTranslatorSource } from './t';

const at = (time: string) => new Date(`2026-12-20T${time}:00Z`);

describe('B845: время в кабинете', () => {
  afterEach(() => setTranslatorSource(null));

  it('по-русски сутки из 24 часов и две цифры часа', () => {
    expect(clockTime(at('06:05'), 'Europe/Moscow')).toBe('09:05');
    expect(clockTime(at('12:00'), 'Europe/Moscow')).toBe('15:00');
  });

  it('по-английски час без нуля впереди', () => {
    const english = createTranslator('en');
    setTranslatorSource(() => english);
    const plain = (text: string) => text.replace(/\s/gu, ' ');
    expect(plain(clockTime(at('06:05'), 'Europe/Moscow'))).toBe('9:05 AM');
    expect(plain(clockTime(at('12:00'), 'Europe/Moscow'))).toBe('3:00 PM');
  });
});
