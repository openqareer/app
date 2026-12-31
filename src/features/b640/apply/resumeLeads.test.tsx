import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../kit';
import { MobileApply } from './MobileApply';
import { WideApply, type WideApplyProps } from './wide/WideApply';

vi.mock('../shell/ShellContext', () => ({
  useShell: () => ({ navigate: () => undefined, search: '', panel: null }),
}));

type Gate = 'open' | 'checking' | 'changed' | 'failed';

const props = (gate: Gate, siteUrl: string | null, approveWaits = gate === 'checking') =>
  ({
    kind: 'site',
    step: 'letter',
    setStep: () => undefined,
    inline: true,
    onSite: true,
    siteUrl,
    resume: { attached: null, gate, retry: () => undefined },
    ...(gate === 'changed' ? { approveSlot: () => undefined } : {}),
    approveWaits,
    letter: { approval: { saved: {} }, draft: { text: '' } },
    variants: {},
    questionnaire: { form: null, draft: {} },
    onApply: () => undefined,
    resumeBody: <Button variant="primary">Одобрить резюме</Button>,
  }) as unknown as WideApplyProps;

const views = {
  1440: (value: WideApplyProps) => <WideApply props={value} sent={null} />,
  390: (value: WideApplyProps) => <MobileApply {...value} />,
};

/** Подпись главной кнопки экрана и все кнопки. */
function buttons(html: string) {
  const all = [...html.matchAll(/<(a|button)[^>]*class="(btn[^"]*)"[^>]*>(.*?)<\/\1>/gsu)].map(
    ([, , className, body]) => ({
      primary: className!.includes('is-primary'),
      text: body!.replace(/<[^>]+>/gu, ''),
    }),
  );
  return {
    all: all.map(({ text }) => text),
    primary: all.filter((it) => it.primary).map(({ text }) => text),
  };
}

describe.each([
  ['1440', views[1440]],
  ['390', views[390]],
])('B955: главная кнопка отклика на %s', (_width, view) => {
  it.each([
    ['ссылка на сайт', 'https://acme.example/job'],
    ['кнопка', null],
  ])('%s: новое резюме сначала одобряют, «Откликнуться» остаётся', (_name, siteUrl) => {
    const changed = buttons(renderToStaticMarkup(view(props('changed', siteUrl))));
    expect(changed.primary).toEqual(['Одобрить резюме']);
    expect(changed.all).toContain('Откликнуться');
    const open = buttons(renderToStaticMarkup(view(props('open', siteUrl))));
    expect(open.primary).toEqual(['Откликнуться']);
    expect(open.all).toContain('Одобрить резюме');
  });

  const place = (html: string) => /class="ap-(?:w-)?lead"/u.test(html);

  it('ответа ещё нет: главной кнопки нет, место под неё держится, откликнуться можно', () => {
    const html = renderToStaticMarkup(view(props('checking', 'https://acme.example/job')));
    expect(buttons(html).primary).toEqual([]);
    expect(buttons(html).all).toContain('Откликнуться');
    expect(place(html)).toBe(true);
  });

  it.each([
    ['проверка упала', 'failed' as const],
    ['ответа не дождались', 'checking' as const],
    ['резюме актуально', 'open' as const],
  ])('%s: главная «Откликнуться», пустого места нет', (_name, gate) => {
    const html = renderToStaticMarkup(view(props(gate, 'https://acme.example/job', false)));
    expect(buttons(html).primary).toEqual(['Откликнуться']);
    expect(place(html)).toBe(false);
  });
});

describe('подпись под «Откликнуться» на сайте работодателя', () => {
  const PASTE = 'Резюме и письмо вставьте в форму на сайте';
  const html = (viaApp: boolean, saved: object | null) =>
    renderToStaticMarkup(
      views[1440]({
        ...props('open', null),
        viaApp,
        resumeOk: true,
        letter: { approval: { saved }, draft: { text: '' } },
      } as unknown as WideApplyProps),
    );

  it('форму заполняет приложение: вставлять не просим, называем неодобренное письмо', () => {
    expect(html(true, null)).not.toContain(PASTE);
    expect(html(true, null)).toContain('Осталось одобрить письмо');
    expect(html(true, {})).not.toContain('Осталось одобрить');
  });

  it('форму заполняет кандидат: подпись прежняя', () => {
    expect(html(false, null)).toContain(PASTE);
  });
});
