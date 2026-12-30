// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { installHumanVacancyLinks } from './installHumanVacancyLinks';

const OLD = 'https://myjobs.adp.com/acme/cx/job/7';
const NEW = 'https://myjobs.adp.com/acme/cx/job-details?reqId=7';

describe('installHumanVacancyLinks (B911)', () => {
  let uninstall: () => void = () => {};
  afterEach(() => {
    uninstall();
    document.body.innerHTML = '';
  });

  it.each(['click', 'auxclick', 'contextmenu'])(
    'на событии %s ссылка получает рабочий адрес до перехода',
    (type) => {
      uninstall = installHumanVacancyLinks(document);
      document.body.innerHTML = `<a href="${OLD}" target="_blank"><span>x</span></a>`;
      const span = document.querySelector('span')!;
      span.dispatchEvent(new MouseEvent(type, { bubbles: true, cancelable: true }));
      expect(document.querySelector('a')!.getAttribute('href')).toBe(NEW);
    },
  );

  it('ссылки внутри приложения и чужие адреса не меняются', () => {
    uninstall = installHumanVacancyLinks(document);
    document.body.innerHTML = '<a href="/profile">a</a>';
    document.querySelector('a')!.dispatchEvent(new MouseEvent('click', { bubbles: true }));
    expect(document.querySelector('a')!.getAttribute('href')).toBe('/profile');
  });
});
