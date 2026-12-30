import { describe, expect, it } from 'vitest';
import { hasOtherSchedule } from './titleSchedule';

describe('смена и занятость в названии', () => {
  it('длинное повторение чисел разбирается сразу', () => {
    const startedAt = performance.now();
    for (const part of ['1 и ', '1 - ', '1st / ', 'первая и ', '1 я и '])
      hasOtherSchedule(part.repeat(2_000), 'Welder 2nd Shift');
    expect(performance.now() - startedAt).toBeLessThan(500);
  });

  it.each([
    ['Packer 1st Shift M-F', 'Packer 2nd Shift M-F'],
    ['Production Supervisor- 3rd Shift', 'Production Supervisor - 2nd Shift'],
    ['Welder - First Shift', 'Welder - Second Shift'],
    ['Welder 1st/2nd Shift', 'Welder 2nd Shift'],
    ['Lifeguard - Day Shift', 'Lifeguard - Evening Shift'],
    ['HGV Technician (Days)', 'HGV Technician (Nights)'],
    ['Mechanic (Weekend Shift)', 'Mechanic (Night Shift)'],
    ['Mechanic - 2nd Shift', 'Mechanic (Weekend Shift)'],
    ['Porter, Overnight', 'Porter, Day Shift'],
    ['Staff Nurse, Full-Time, Days', 'Staff Nurse, Part-Time, Days'],
    ['Dentist (Full-Time or Part-Time)', 'Dentist (Full Time)'],
    ['LPN - FT', 'LPN - PT'],
    ['Упаковщик, 1 смена', 'Упаковщик, 2 смена'],
    ['Оператор (1-я смена)', 'Оператор (3-я смена)'],
    ['Оператор, первая смена', 'Оператор, вторая смена'],
    ['Кладовщик (ночная смена)', 'Кладовщик (дневная смена)'],
    ['Кассир в вечернюю смену', 'Кассир на выходные'],
    ['Бухгалтер (полная занятость)', 'Бухгалтер (частичная занятость)'],
    ['Продавец, полный день', 'Продавец, неполный день'],
  ])('%s и %s — разные', (a, b) => {
    expect(hasOtherSchedule(a, b)).toBe(true);
    expect(hasOtherSchedule(b, a)).toBe(true);
  });

  it.each([
    ['Tester 2nd shift', 'Tester'],
    ['Teacher - Full-Time', 'Teacher'],
    ['Packer 2nd Shift - Austin', 'Packer, 2nd shift - Dallas'],
    ['Packer 1st Shift', 'Packer, Day Shift'],
    ['Cook Full Time', 'Full-time Cook'],
    ['Welder 1st Shift', 'Welder - Full Time'],
    ['Counselor, Summer Day Camp', 'Counselor, Evening'],
    ['Caregiver (Day Program)', 'Caregiver, Nights'],
    ['Driver, $200 per day', 'Driver, Night Shift'],
    ['Clerk FT MYERS', 'Clerk PT'],
    ['Installer 30-FT', 'Installer Part Time'],
    ['Full Stack Engineer', 'Full Stack Engineer, Part-Time'],
    ['Second Cook', 'First Cook'],
    ['Медсестра дневного стационара', 'Медсестра (ночная смена)'],
    ['Начальник смены', 'Начальник смены (ночь)'],
    ['Кладовщик 2 разряда, 1 смена', 'Кладовщик 3 разряда, 1 смена'],
  ])('%s и %s — решает текст', (a, b) => {
    expect(hasOtherSchedule(a, b)).toBe(false);
    expect(hasOtherSchedule(b, a)).toBe(false);
  });
});
