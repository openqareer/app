import { describe, expect, it } from 'vitest';
import {
  MIN_PASSWORD_LENGTH,
  deriveUsernameFromEmail,
  getEmailError,
  getNameError,
  getPasswordError,
  sanitizeEmail,
  sanitizeName,
} from './accountValidation';

describe('sanitizeName', () => {
  it('keeps Cyrillic and Latin letters, spaces and hyphens', async () => {
    expect(sanitizeName('Алексей Денисов')).toBe('Алексей Денисов');
    expect(sanitizeName('Anna-Maria')).toBe('Anna-Maria');
  });

  it('strips digits and punctuation as the candidate types', async () => {
    expect(sanitizeName('Алексей123!')).toBe('Алексей');
  });

  it('caps the length instead of silently accepting anything', async () => {
    expect(sanitizeName('я'.repeat(80))).toHaveLength(50);
  });
});

describe('getNameError', () => {
  it('names the field when it is empty', async () => {
    expect(getNameError('')).toBe('Введите имя');
    expect(getNameError('   ')).toBe('Введите имя');
  });

  it('accepts an ordinary Russian first name', async () => {
    expect(getNameError('Алексей')).toBeNull();
  });

  it('explains what characters are allowed', async () => {
    expect(getNameError('A1')).toContain('буквы');
  });

  it.each([
    'Олексій Ґонта',
    'Їжак Євген',
    'Әлия Қасымова',
    'José Müller',
    'Łukasz Żółć',
    "O'Brien",
    'D’Artagnan',
    'Анна-Мария Д.',
    'José',
  ])('accepts a real name in any alphabet: %s', (name) => {
    expect(getNameError(name)).toBeNull();
  });

  it.each(['QA Prod 1', 'Имя_Фамилия', 'name@x', '<script>'])('still rejects %s', (name) => {
    expect(getNameError(name)).not.toBeNull();
  });
});

describe('sanitizeName in other alphabets', () => {
  it('keeps letters of any alphabet, apostrophes and dots, drops digits', async () => {
    expect(sanitizeName("Олексій O'Brien Д. 42")).toBe("Олексій O'Brien Д. ");
  });
});

describe('sanitizeEmail / getEmailError', () => {
  it('accepts a normal address', async () => {
    expect(getEmailError('alexey@example.com')).toBeNull();
  });

  it('names the field when it is empty', async () => {
    expect(getEmailError('')).toBe('Введите email');
  });

  it('rejects an address without a domain zone', async () => {
    expect(getEmailError('alexey@example')).toBe('Введите корректный email');
  });

  it('rejects plus-aliases, matching the eterapy rule the owner asked for', async () => {
    expect(getEmailError('alexey+job@example.com')).toContain('+');
    expect(sanitizeEmail('alexey+job@example.com')).toBe('alexeyjob@example.com');
  });

  it('drops characters an address cannot contain', async () => {
    expect(sanitizeEmail('алексей a@example.com')).toBe('a@example.com');
  });
});

describe('getPasswordError', () => {
  it('lets an eight-character password through', async () => {
    expect(MIN_PASSWORD_LENGTH).toBe(8);
    expect(getPasswordError('parol123')).toBeNull();
  });

  it('rejects anything shorter and says the actual minimum', async () => {
    expect(getPasswordError('parol12')).toContain('8');
  });

  it('names the field when it is empty', async () => {
    expect(getPasswordError('')).toBe('Введите пароль');
  });

  it('rejects a single repeated character', async () => {
    expect(getPasswordError('aaaaaaaa')).not.toBeNull();
  });
});

describe('deriveUsernameFromEmail', () => {
  // The owner asked why a login field exists at all. It does not any more —
  // the account still needs a stable handle, so we derive one.
  it('uses the local part of the address', async () => {
    expect(await deriveUsernameFromEmail('alexey@example.com', () => false)).toBe('alexey');
  });

  it('normalises characters the handle cannot hold', async () => {
    expect(await deriveUsernameFromEmail('Alexey.D-1@example.com', () => false)).toBe('alexey.d-1');
  });

  it('falls back when the local part is too short to be a handle', async () => {
    expect(await deriveUsernameFromEmail('ab@example.com', () => false)).toMatch(/^ab[0-9a-z]+$/u);
  });

  it('resolves a collision instead of failing registration', async () => {
    const taken = new Set(['alexey', 'alexey2']);
    expect(await deriveUsernameFromEmail('alexey@example.com', (name) => taken.has(name))).toBe(
      'alexey3',
    );
  });
});
