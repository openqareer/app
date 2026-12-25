import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { Button } from '../kit';
import { MobileApply } from './MobileApply';
import { WideApply, type WideApplyProps } from './wide/WideApply';

vi.mock('../shell/ShellContext', () => ({
  useShell: () => ({ navigate: () => undefined, search: '', panel: null }),
}));

const props = (approves: boolean, siteUrl: string | null) =>
  ({
    kind: 'site',
    step: 'letter',
    setStep: () => undefined,
    inline: true,
    onSite: true,
    siteUrl,
    resume: { attached: null, gate: approves ? 'changed' : 'open', retry: () => undefined },
    ...(approves ? { approveSlot: () => undefined } : {}),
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
    const changed = buttons(renderToStaticMarkup(view(props(true, siteUrl))));
    expect(changed.primary).toEqual(['Одобрить резюме']);
    expect(changed.all).toContain('Откликнуться');
    const open = buttons(renderToStaticMarkup(view(props(false, siteUrl))));
    expect(open.primary).toEqual(['Откликнуться']);
    expect(open.all).toContain('Одобрить резюме');
  });
});
