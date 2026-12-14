// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mount, type Mounted } from '../kit/testDom';
import { ShellProvider } from '../shell/ShellContext';
import { buildResponseRow } from './model/responseRow';
import { application } from './model/testApplication';
import { ResponsesTable } from './ResponsesTable';

let view: Mounted | null = null;

afterEach(() => {
  view?.unmount();
  view = null;
  vi.unstubAllGlobals();
});

const SHELL = { path: '/app/responses', search: '', navigate: () => undefined } as never;
const ITEM = (() => {
  const app = application();
  return { application: app, row: buildResponseRow(app) };
})();

async function render(openId: string | null, phone: boolean): Promise<HTMLElement> {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: phone && query.includes('max-width'),
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
  await act(async () => {
    view = mount(
      <ShellProvider value={SHELL}>
        <ResponsesTable
          items={[ITEM]}
          sort={{ key: 'next', direction: 'asc' }}
          onSort={() => undefined}
          openId={openId}
          detail={<p>Что дальше</p>}
          nextId={null}
          onToggle={() => undefined}
        />
      </ShellProvider>,
    );
  });
  return document.body;
}

describe('B843: строки «Откликов» по макету g20', () => {
  it('1440: у раскрытой строки шеврон «Свернуть: должность, компания»', async () => {
    const body = await render(ITEM.row.id, false);
    const fold = body.querySelector('button.ot-collapse');
    expect(fold?.getAttribute('aria-label')).toBe(
      `Свернуть: ${ITEM.row.role}, ${ITEM.row.company}`,
    );
    expect(fold?.getAttribute('aria-expanded')).toBe('true');
  });

  it('390: строка — одна кнопка, плашка стадии внутри неё', async () => {
    const body = await render(null, true);
    const main = body.querySelector('button.ot-m-main');
    expect(main?.querySelector('.tag')?.textContent).toBe(ITEM.row.tag.label);
    expect(main?.textContent).toContain(ITEM.row.role);
    expect(body.querySelector('td.ot-c-st')).toBeNull();
  });
});
