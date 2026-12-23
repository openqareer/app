import { describe, expect, it } from 'vitest';
import { parseResumeContent } from '../../workspace/resumeParser';
import { resumeFromText } from './resumeFromText';

const read = (text: string) => {
  const { resume, usable } = resumeFromText(text);
  return {
    usable,
    name: resume.fullName,
    jobs: resume.jobs.map((job) => [job.role, job.company, job.start, job.end, job.current]),
    bullets: resume.jobs.flatMap((job) => job.bullets),
  };
};

describe('B919: порядок строк места работы', () => {
  it('es: должность, компания S.L. и даты отдельными строками', () => {
    const result = read(
      'Lucía García\nContadora\n\nExperiencia laboral\nJefa de contabilidad\nNorte S.L.\nmarzo de 2021 – actualidad\n- Reduje recargos e intereses\nContadora\nSur S.A.\nsept. 2017 a febrero de 2021\n- IVA\n\nFormación\nUniversidad de Sevilla, Grado en ADE, 2017',
    );
    expect(result.usable).toBe(true);
    expect(result.jobs).toEqual([
      ['Jefa de contabilidad', 'Norte S.L.', '03.2021', '', true],
      ['Contadora', 'Sur S.A.', '09.2017', '02.2021', false],
    ]);
    expect(result.bullets).toEqual(['Reduje recargos e intereses', 'IVA']);
  });

  it('pt: «multas e juros» не склеиваются, Ltda. остаётся компанией', () => {
    const result = read(
      'Ana Souza\nContadora\n\nExperiência profissional\nCoordenadora contábil\nNorte Ltda.\ndesde março de 2021\n- Reduzi multas e juros\nContadora\nSul S.A.\n09/2017 – 02/2021\n- ICMS\n\nFormação\nUniversidade de São Paulo, Ciências Contábeis, 2017',
    );
    expect(result.jobs).toEqual([
      ['Coordenadora contábil', 'Norte Ltda.', '03/2021', '', true],
      ['Contadora', 'Sul S.A.', '09/2017', '02/2021', false],
    ]);
    expect(result.bullets).toEqual(['Reduzi multas e juros', 'ICMS']);
  });

  it('de: «Должность, компания», и одно русское слово не отключает чтение', () => {
    const result = read(
      'Julia Becker\nBilanzbuchhalterin\n\nBerufserfahrung\nLeiterin Buchhaltung, Nordhafen GmbH\nseit März 2021\n- Team\nBuchhalterin, Alsterbau AG\n09/2017 bis 02/2021\n- USt\n\nSprachen\nDeutsch, Русский',
    );
    expect(result.usable).toBe(true);
    expect(result.jobs).toEqual([
      ['Leiterin Buchhaltung', 'Nordhafen GmbH', '03/2021', '', true],
      ['Buchhalterin', 'Alsterbau AG', '09/2017', '02/2021', false],
    ]);
  });

  it('fr: «Должность, компания» с Inc.', () => {
    const result = read(
      'Camille Martin\nComptable\n\nExpérience professionnelle\nCheffe comptable, Nord SAS\nmars 2021 à aujourd’hui\n- Équipe\nComptable, Acme, Inc.\nseptembre 2017 - février 2021\n- TVA',
    );
    expect(result.jobs).toEqual([
      ['Cheffe comptable', 'Nord SAS', '03.2021', '', true],
      ['Comptable', 'Acme, Inc.', '09.2017', '02.2021', false],
    ]);
  });
});

describe('B919: когда файл не заменяет черновик', () => {
  it('место без компании при найденной учёбе', () => {
    const result = read(
      'Julia Becker\n\nBerufserfahrung\nBuchhaltung\n2019 bis 2021\n\nAusbildung\nUniversität Hamburg, B.Sc. BWL, 2017',
    );
    expect(result.usable).toBe(false);
  });

  it('раздел опыта без единого прочитанного места', () => {
    expect(
      read('Julia Becker\n\nBerufserfahrung\nViele Jahre in der Buchhaltung.\n\nAusbildung\nUniversität Hamburg, 2017')
        .usable,
    ).toBe(false);
  });

  it('без раздела опыта учёбы достаточно', () => {
    expect(read('Julia Becker\n\nAusbildung\nUniversität Hamburg, B.Sc. BWL, 2017').usable).toBe(true);
  });
});

describe('B919: имя из первой строки', () => {
  it('в русском резюме имя остаётся тем, что нашёл общий разбор', () => {
    const text = 'Lucía García\n\nОбразование\nМГУ, 2010';
    expect(read(text).name).toBe(parseResumeContent(text).fullName ?? '');
  });

  it('в испанском берётся', () => {
    expect(read('Lucía García\n\nFormación\nUniversidad de Sevilla, Grado en ADE, 2017').name).toBe(
      'Lucía García',
    );
  });
});

describe('B919: замечания ревью', () => {
  it('обычный английский файл с «Professional Experience» читает общий разбор', () => {
    const result = read(
      'Jane Roe\n\nProfessional Experience\nAcme\nSenior QA\nJan 2020 – Present\n- Tests',
    );
    expect(result.jobs[0]?.[1]).not.toBe('Senior QA');
  });

  it('незнакомый после опыта раздел не становится пунктами места', () => {
    const result = read(
      'Lucía García\n\nExperiencia laboral\nJefa de contabilidad\nNorte S.L.\n2020 – actualmente\n- IVA\nCertificaciones\nCurso de NIIF',
    );
    expect(result.jobs).toEqual([['Jefa de contabilidad', 'Norte S.L.', '2020', '', true]]);
    expect(result.bullets).toEqual(['IVA']);
  });

  it('«Компания, город» под должностью', () => {
    const result = read(
      'Ana Ruiz\n\nExperiencia profesional\nIngeniero QA\nBanco Santander, Madrid\nmarzo 2020 – hasta la actualidad\n- Pruebas',
    );
    expect(result.jobs).toEqual([['Ingeniero QA', 'Banco Santander', '03.2020', '', true]]);
  });
});
