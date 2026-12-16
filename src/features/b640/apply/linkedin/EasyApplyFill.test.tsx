import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  EasyApplyLine,
  easyApplyAction,
  easyApplyText,
  resumeNote,
  watchesWindow,
} from './EasyApplyFill';

describe('B641: ответы в форме LinkedIn из .app', () => {
  it('готовая форма — кандидат проверяет её и подтверждает отправку в приложении', () => {
    expect(easyApplyText({ outcome: 'ready', failureCode: null, missing: 0 })).toBe(
      'Ответы в форме LinkedIn. Проверьте их в окне LinkedIn и нажмите «Отправить в LinkedIn»',
    );
    expect(easyApplyAction({ kind: 'done', outcome: 'ready', text: '' })).toBe('send');
    expect(easyApplyAction({ kind: 'idle' })).toBe('fill');
    expect(easyApplyAction({ kind: 'done', outcome: 'needs_candidate', text: '' })).toBe('fill');
  });

  it('отправка не прошла — кандидату путь в вакансию, без кодов', () => {
    expect(
      easyApplyText({ outcome: 'failed', failureCode: 'form_timeout', missing: 0 }, true),
    ).toBe('Отклик не отправился. Откройте вакансию и отправьте в ней');
  });

  it('оставшиеся вопросы кандидат заполняет сам', () => {
    expect(easyApplyText({ outcome: 'needs_candidate', failureCode: null, missing: 2 })).toBe(
      'Ответы в форме LinkedIn. Осталось 2 вопроса — ответьте в окне LinkedIn и отправьте',
    );
  });

  it('ошибка без кодов и технических слов', () => {
    const text = easyApplyText({ outcome: 'failed', failureCode: 'no_easy_apply', missing: 0 });
    expect(text).toBe('Форма LinkedIn не заполнилась. Откройте вакансию и ответьте в ней');
    expect(renderToStaticMarkup(<EasyApplyLine state={{ kind: 'error', text }} />)).not.toContain(
      'no_easy_apply',
    );
  });
});

describe('B868: какой файл резюме уйдёт с откликом', () => {
  it('наш одобренный файл называем по имени', () => {
    expect(resumeNote({ resumeFile: 'A.pdf', resumeOurs: true }, true)).toBe(
      'Резюме в форме — «A.pdf», одобренное вами',
    );
  });

  it('LinkedIn оставил свой файл — не выдаём его за наш', () => {
    expect(resumeNote({ resumeFile: 'Profile.pdf', resumeOurs: false }, true)).toBe(
      'LinkedIn приложит «Profile.pdf», а не одобренное вами резюме',
    );
  });

  it('резюме не одобрено — называем файл LinkedIn', () => {
    expect(resumeNote({ resumeFile: 'Profile.pdf' }, false)).toBe(
      'Резюме под вакансию не одобрено: LinkedIn приложит «Profile.pdf»',
    );
  });

  it('форма не показала файл — просим проверить', () => {
    expect(resumeNote({}, true)).toBe('Какой файл резюме уйдёт, проверьте в окне LinkedIn');
  });

  it('заметка о файле стоит в тексте готовой формы, но не после отправки', () => {
    const ready = { outcome: 'ready', failureCode: null, missing: 0 } as const;
    expect(easyApplyText(ready, false, 'Резюме в форме — «A.pdf», одобренное вами')).toBe(
      'Ответы в форме LinkedIn. Резюме в форме — «A.pdf», одобренное вами. Проверьте всё в окне LinkedIn и нажмите «Отправить в LinkedIn»',
    );
    expect(easyApplyText({ ...ready, outcome: 'sent' }, true, 'x')).toBe(
      'Отклик отправлен в LinkedIn',
    );
  });
});

describe('B868: когда приложение следит за окном LinkedIn', () => {
  const done = (outcome: 'ready' | 'needs_candidate' | 'sent' | 'failed') =>
    watchesWindow({ kind: 'done', outcome, text: '' });

  it('форма готова или кандидат дозаполняет её в окне — отправка там будет замечена', () => {
    expect(done('ready')).toBe(true);
    expect(done('needs_candidate')).toBe(true);
  });

  it('отклик отправлен, не заполнился или ещё не начат — следить не за чем', () => {
    expect(done('sent')).toBe(false);
    expect(done('failed')).toBe(false);
    expect(watchesWindow({ kind: 'idle' })).toBe(false);
    expect(watchesWindow({ kind: 'filling' })).toBe(false);
  });
});
