import { describe, expect, it } from 'vitest';
import { vacancyTextLanguage } from './vacancyLanguage';

const CASES: readonly (readonly [string, string, string])[] = [
  ['en', 'Product Manager', 'About the role: you will work with our team and own the roadmap.'],
  [
    'de',
    'Teamleitung (m/w/d)',
    'Wir suchen für unser Büro in Berlin eine Person, die mit uns arbeitet.',
  ],
  ['de', 'Koch (w/m/d)', ''],
  ['es', 'Desarrollador Java', 'Buscamos una persona con experiencia en el equipo de desarrollo.'],
  ['es', 'Analista Contable - Cuentas por Pagar', ''],
  ['pt', 'Analista de Marketing', 'Buscamos um profissional com experiência em vendas e não só.'],
  ['fr', 'Développeur Angular F/H', ''],
  ['fr', 'Chef de projet', 'Rejoignez notre équipe et participez aux projets de nos clients.'],
  ['ru', 'Менеджер по продажам', 'Работа в офисе.'],
  ['ru', 'Sales manager', 'Требуется менеджер.'],
  [
    'other',
    'Junior Auditor',
    'Van lokale bedrijven tot grote groepen: wij zijn een team voor jou met een doel.',
  ],
  ['other', 'エンジニア', 'Tokyo'],
  ['unknown', 'Associate AI Engineer', ''],
  ['unknown', 'Comprador Sr.', ''],
];

describe('B918: язык вакансии по названию и выдержке', () => {
  it.each(CASES)('%s: %s', (language, title, summary) => {
    expect(vacancyTextLanguage(title, summary)).toBe(language);
  });

  it('хвост юрлица «d.o.o.» не делает английский текст португальским', () => {
    const title = 'AI Transformation Lead (f/m/d) – Group Technology';
    expect(vacancyTextLanguage(title, `${title} — A1 Srbija d.o.o. — Vienna`)).not.toBe('pt');
  });
});
