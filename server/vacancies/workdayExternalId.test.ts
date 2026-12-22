import { describe, expect, it } from 'vitest';
import { workdayExternalId } from './workdayExternalId';

const id = (tail: string, ...bulletFields: string[]) =>
  workdayExternalId({ externalPath: `/job/Perth/${tail}`, bulletFields });

describe('B886: номер вакансии Workday', () => {
  // Пары «первое поле, конец адреса» взяты с досок на проде 22.12.
  it.each([
    ['JR1999599', 'Engineer_JR1999599-1'],
    ['JR 2026-113173', 'Nurse_JR-2026-113173'],
    ['Req.167349', 'Director_Req167349'],
    ['Requisition - 2026201668', 'Teacher_2026201668'],
    ['JS-182111', 'Business-Operations-Associate_JR-182111'],
    ['R9100613', 'Mechanical-Fitter_R0100613'],
    ['27-CY-08', 'Cybersecurity-Chief-Engineer_27-CY-08'],
    ['R26_6804', 'Store-Leader_R26_6804'],
    ['JR100018', 'Housekeeping---Houseperson_-1'],
  ])('настоящий номер %s остаётся прежним', (value, tail) => {
    expect(id(tail, value)).toBe(value);
  });

  it.each([
    ['Continuing', 'Lecturer_0155001', '0155001'],
    ['Cable Beach, WA', 'Cleaner_JR116157-1', 'JR116157'],
    ['Store 42465 SONORA TX', 'Store-Leader--Manager-Trainee-_R26_6804', 'R26_6804'],
    ['Posted Yesterday', 'Safety-Internship-Program_JR17549', 'JR17549'],
    ['Closing Date: 29/12/2026', 'Avaloq-Engineer_R-00287153', 'R-00287153'],
    ['US - FL - Tampa', 'Legal-Secretary_R800-2026-1', 'R800-2026'],
    ['Safety & Security Officer', 'Safety---Security-Officer_R-04174', 'R-04174'],
    ['14710 - EBTBD', 'Desktop-Support-Analyst_JR101808-1', 'JR101808'],
    ['0', 'Compensation-Analyst_JR2790', 'JR2790'],
  ])('вместо «%s» номер берётся из адреса', (value, tail, expected) => {
    expect(id(tail, value)).toBe(expected);
  });

  it('без первого поля номером остаётся путь, без номера в адресе остаётся первое поле', () => {
    expect(id('Analyst_JR1')).toBe('/job/Perth/Analyst_JR1');
    expect(id('Research---Corporate-Access_', 'Hong Kong')).toBe('Hong Kong');
  });
});
