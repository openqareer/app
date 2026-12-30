import { describe, expect, it } from 'vitest';

import { readSuccessFactorsPage } from './successFactorsPage';

const page = (block: string, tail = '') =>
  `<html><body><div class="jobDisplay"><div class="job">${block}</div></div>${tail}</body></html>`;
const note = (text: string) => page(`<p><strong>${text}</strong></p>`);

const CLOSED = [
  'Sorry, this position has been filled.',
  'Although we are no longer accepting applications for this role, thank you.',
  'The posting for this opportunity has expired',
  'This job is no longer taking applications',
  'The posting period for this vacancy has ended',
  'Diese Stelle wurde leider bereits besetzt',
  'Désolé, ce poste est déjà pourvu',
  'Lo sentimos, esta posición ya está cubierta',
  'La fase de postulaciones de este proceso ha concluido',
  'O período de inscrição para essa vaga foi encerrado',
  'Desculpe, essa vaga já foi preenchida',
  'Spiacenti, questa posizione è già stata assegnata',
  'Xin lỗi, vị trí này đã được tuyển',
];

describe('readSuccessFactorsPage', () => {
  it.each(CLOSED)('одна короткая строка вместо описания — закрыта: %s', (text) => {
    expect(readSuccessFactorsPage(note(text))).toEqual({ kind: 'closed', text });
  });

  it('пустые div рядом с абзацем не мешают', () => {
    const html = page('<p>Position filled</p>\n <div> </div>');
    expect(readSuccessFactorsPage(html).kind).toBe('closed');
  });

  it.each(['jobdescription', 'joblayouttoken rtltextaligneligible'])(
    'описание (%s) — открыта',
    (css) => {
      const html = page(`<p>Apply now</p><span class="${css}">We are hiring</span>`);
      expect(readSuccessFactorsPage(html).kind).toBe('open');
    },
  );

  it.each([
    ['пустой блок', page('')],
    ['два абзаца', page('<p>One</p><p>Two</p>')],
    ['текст вне абзаца', page('<p>One</p> and more')],
    ['список внутри', page('<p>One<ul><li>x</li></ul></p>')],
    ['длинный абзац', note('слово '.repeat(90))],
    ['временная ошибка', note('An error occurred, please try again later.')],
    ['обслуживание', note('The site is down for maintenance.')],
    ['обрезанная страница', '<div class="job"><p>Position filled</p>'],
    ['нет блока вакансии', '<p>Position filled</p>'],
    ['раздутый блок', page(`<p>x</p>${'<div> </div>'.repeat(2_000)}`)],
  ])('%s — неясно', (_, html) => {
    expect(readSuccessFactorsPage(html).kind).toBe('unclear');
  });
});
