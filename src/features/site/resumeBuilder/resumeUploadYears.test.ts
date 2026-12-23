// B919: даты одними годами и заголовок раздела сразу под именем.
import { describe, expect, it } from 'vitest';
import { resumeFromText } from './resumeFromText';

const job = (resume: ReturnType<typeof resumeFromText>['resume']) =>
  resume.jobs.map((entry) => [entry.company, entry.role, entry.start, entry.end, entry.bullets]);

const head = 'Lucía García\nContadora\n\nExperiencia profesional\nNorte S.L. — Jefa de contabilidad\n03/2021 – actualidad\n- Equipo\n';

describe('B919: годы и заголовки при загрузке', () => {
  it.each([
    ['годы в скобках своей строкой', 'Sur S.A. — Contadora\n(2015/2017)'],
    ['годы в скобках после названия', 'Sur S.A. — Contadora (2015/2017)'],
    ['годы через дефис', 'Sur S.A. — Contadora\n2015 - 2017'],
    ['годы через косую черту без скобок', 'Sur S.A. — Contadora\n2015/2017'],
  ])('%s: второе место читается, годы остаются', (_, second) => {
    const { resume, usable } = resumeFromText(`${head}${second}\n- IVA`);

    expect(job(resume)).toEqual([
      ['Norte S.L.', 'Jefa de contabilidad', '03/2021', '', ['Equipo']],
      ['Sur S.A.', 'Contadora', '2015', '2017', ['IVA']],
    ]);
    expect(usable).toBe(true);
  });

  it('открытый срок в скобках читается как «по сегодня»', () => {
    const { resume } = resumeFromText(`${head}Sur S.A. — Contadora (2019 - actualidad)\n- IVA`);

    expect(resume.jobs[1]).toMatchObject({ company: 'Sur S.A.', start: '2019', current: true });
  });

  it('пункт списка с годами в скобках местом работы не становится', () => {
    const { resume } = resumeFromText(`${head}- Proyecto SAP (2015/2016)`);

    expect(resume.jobs).toHaveLength(1);
    expect(resume.jobs[0].bullets).toEqual(['Equipo', 'Proyecto SAP (2015/2016)']);
  });

  it.each(['Experiencia', 'Experiencia profesional', 'Formación', 'Berufserfahrung', 'Profil'])(
    'раздел «%s» сразу под именем должностью не становится',
    (title) => {
      const text = `Lucía García\n${title}\nNorte S.L. — Contadora\n03/2021 – actualidad\n- Equipo`;

      expect(resumeFromText(text).resume.title).toBe('');
    },
  );
});
