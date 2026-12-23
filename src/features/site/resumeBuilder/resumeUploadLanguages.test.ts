import { describe, expect, it } from 'vitest';
import { builderFromText } from './resumeFromFile';
import { sampleBuilderResume } from '../../../../shared/resumeBuilder/samples';
import { builderResumeText } from '../../../../shared/resumeBuilder/text';
import { compactBuilderResume } from '../../../../shared/resumeBuilder/model';

/** Как люди пишут резюме в этих странах: свои заголовки, месяцы и «по настоящее время». */
const WRITTEN = {
  de: {
    name: 'Julia Becker',
    text: 'Julia Becker\nBilanzbuchhalterin\njulia@example.com\n\nBerufserfahrung\nNordhafen GmbH — Leiterin Buchhaltung\nseit März 2021\n- Team\nAlsterbau AG — Buchhalterin\n09/2017 bis 02/2021\n- USt\n\nAusbildung\nUniversität Hamburg, B.Sc. BWL, 2017\n\nKenntnisse\nSAP, HGB, IFRS',
    companies: ['Nordhafen GmbH', 'Alsterbau AG'],
    school: 'Universität Hamburg',
  },
  es: {
    name: 'Lucía García',
    text: 'Lucía García\nContadora\nlucia@example.com\n\nExperiencia laboral\nNorte SL — Jefa de contabilidad\nmarzo de 2021 – actualidad\n- Equipo\nSur SA — Contadora\nsept. 2017 a febrero de 2021\n- IVA\n\nFormación académica\nUniversidad de Sevilla, Grado en ADE, 2017\n\nCompetencias\nSAP, NIIF, Excel',
    companies: ['Norte SL', 'Sur SA'],
    school: 'Universidad de Sevilla',
  },
  fr: {
    name: 'Camille Martin',
    text: 'Camille Martin\nComptable\ncamille@example.com\n\nExpérience professionnelle\nNord SAS — Cheffe comptable\nmars 2021 à aujourd’hui\n- Équipe\nSud SA — Comptable\nseptembre 2017 - février 2021\n- TVA\n\nFormation\nUniversité de Lyon, Master CCA, 2017\n\nCompétences\nSAP, IFRS, Excel',
    companies: ['Nord SAS', 'Sud SA'],
    school: 'Université de Lyon',
  },
  'pt-BR': {
    name: 'Ana Souza',
    text: 'Ana Souza\nContadora\nana@example.com\n\nExperiência profissional\nNorte Ltda — Coordenadora contábil\ndesde março de 2021\n- Equipe\nSul SA — Contadora\nset. de 2017 até fev. de 2021\n- ICMS\n\nFormação acadêmica\nUniversidade de São Paulo, Ciências Contábeis, 2017\n\nHabilidades\nSAP, IFRS, Excel',
    companies: ['Norte Ltda', 'Sul SA'],
    school: 'Universidade de São Paulo',
  },
} as const;

describe('B919: «Загрузить готовое» читает резюме на языках сайта', () => {
  it.each(Object.entries(WRITTEN))('%s: места, даты и учёба', (_lang, cv) => {
    const resume = builderFromText(cv.text);
    expect(resume.fullName).toBe(cv.name);
    // Разделитель даты берётся из файла: «09/2017» остаётся с косой чертой.
    const dotted = (value: string) => value.replace('/', '.');
    expect(
      resume.jobs.map((job) => [job.company, dotted(job.start), dotted(job.end), job.current]),
    ).toEqual([
      [cv.companies[0], '03.2021', '', true],
      [cv.companies[1], '09.2017', '02.2021', false],
    ]);
    expect(resume.education[0].school).toContain(cv.school);
    expect(resume.education[0].year).toBe('2017');
  });

  it.each(['en', 'de', 'es', 'fr', 'pt-BR'] as const)(
    '%s: текст самого конструктора читается обратно',
    (lang) => {
      const sample = compactBuilderResume(sampleBuilderResume(lang));
      const resume = builderFromText(builderResumeText(sample));
      expect(resume.jobs.map((job) => [job.role, job.current])).toEqual(
        sample.jobs.map((job) => [job.role, job.current]),
      );
      expect(resume.education).toHaveLength(sample.education.length);
    },
  );

  it('обычные слова в фразах не становятся месяцами', () => {
    const text =
      'Jane Roe\n\nWork Experience\nAcme — Manager\nMarch 2019 — present\n- Rolled out 2020 pricing plan\n- Set 2021 goals in mar 2.2020 build\n\nEducation\nMIT, BSc, 2015';
    const bullets = builderFromText(text).jobs[0].bullets.join(' ');
    expect(bullets).toContain('Rolled out 2020 pricing plan');
    expect(bullets).toContain('Set 2021 goals in mar 2.2020 build');
  });
});
