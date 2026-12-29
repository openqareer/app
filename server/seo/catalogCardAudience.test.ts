import { describe, expect, it } from 'vitest';
import { cardCountry, cardTier, isRussianText } from './catalogCardAudience';

describe('русский текст вакансии (B976)', () => {
  it.each(['Менеджер по продажам', 'Разработчик C#: ведение проекта, объём задач'])(
    'русский: %s',
    (text) => {
      expect(isRussianText(text)).toBe(true);
    },
  );

  it.each([
    ['украинский', 'Менеджер з продажів, досвід роботи від року'],
    ['белорусский', 'Інжынер-праграміст, вопыт працы ад года'],
    ['белорусский с ў', 'Кіраўнік аддзела'],
    ['сербский', 'Продавац у маркету, ноћна смена'],
    ['казахский', 'Сатушы қажет'],
    ['болгарский', 'Служител във фирма'],
    ['латиница', 'Sales Manager'],
  ])('не русский (%s): %s', (_language, text) => {
    expect(isRussianText(text)).toBe(false);
  });
});

describe('страна карточки для долей (B976)', () => {
  it.each(['Scottsdale, AZ', 'Bethesda, MD', 'Wilmington, DE', 'San Jose, CA', 'Indianapolis, IN'])(
    '%s это США, а не страна с тем же кодом',
    (location) => {
      expect(cardCountry(location)).toBe('US');
    },
  );

  it.each([
    ['Berlin, DE', 'DE'],
    ['Bangalore, IN', 'IN'],
    ['Toronto, ON, CA', 'CA'],
    ['Москва', 'RU'],
  ])('%s → %s', (location, code) => {
    expect(cardCountry(location)).toBe(code);
  });

  it('без места страна не определена', () => {
    expect(cardCountry(null)).toBe('unknown');
  });
});

describe('ступень отбора (B976)', () => {
  const tier = (over: Partial<Parameters<typeof cardTier>[0]>) =>
    cardTier({
      title: 'Developer',
      summary: 'We build software.',
      location: 'Berlin, Germany',
      isRemote: false,
      ...over,
    });

  it('0: вакансия на русском', () => {
    expect(tier({ title: 'Разработчик', location: 'Москва' })).toBe(0);
  });

  it.each(['Remote - Europe', 'EMEA', 'Worldwide', 'Тбилиси, Georgia'])(
    '1: удалёнка, доступная не из одной чужой страны: %s',
    (location) => {
      expect(tier({ isRemote: true, location })).toBe(1);
    },
  );

  it('2: переезд вне США и Канады', () => {
    expect(tier({ summary: 'Relocation and visa sponsorship provided.' })).toBe(2);
  });

  it('переезд внутри США не поднимает карточку', () => {
    expect(tier({ summary: 'Relocation bonus.', location: 'Juneau, AK' })).toBe(5);
  });

  it('3: удалёнка вне США и Канады раньше остальной', () => {
    expect(tier({ isRemote: true, location: 'Remote - Brazil' })).toBe(3);
  });

  it.each(['Remote - United States', 'Scottsdale, AZ', 'Remote, Canada'])(
    '4: удалёнка только из США или Канады: %s',
    (location) => {
      expect(tier({ isRemote: true, location })).toBe(4);
    },
  );

  it('5: остальное', () => {
    expect(tier({})).toBe(5);
  });
});
