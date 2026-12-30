// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { click, mount, type Mounted } from '../kit/testDom';
import type { IdentityFacts } from './ats/atsIdentity';

const load = vi.hoisted(() => vi.fn<() => Promise<IdentityFacts>>());
vi.mock('./ats/atsFacts', () => ({ loadAtsFacts: load }));
vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener: () => undefined, removeEventListener: () => undefined }));

const { AutoContacts } = await import('./AutoContacts');

let view: Mounted | null = null;
beforeEach(() => load.mockReset());
afterEach(() => view?.unmount());

const flush = () => act(async () => { await Promise.resolve(); });
const text = () => view!.container.textContent ?? '';
async function open() {
  view = mount(<AutoContacts />);
  await flush();
}

describe('B922: контакты автоотклика вместо типовых вопросов', () => {
  it('показывает значения, которые уйдут работодателю, и два обещания', async () => {
    load.mockResolvedValue({ fullName: 'Марина Соколова', email: 'marina@example.test', phone: '+7 900 000-00-00', city: 'Казань', location: 'Казань, Россия' });
    await open();
    for (const shown of ['Марина Соколова', 'marina@example.test', '+7 900 000-00-00', 'Казань, Россия', 'Согласие на обработку данных', 'Если работодатель спросит что-то ещё, отклик подождёт вас']) {
      expect(text()).toContain(shown);
    }
    expect(text()).not.toContain('LinkedIn');
    expect(view!.container.querySelectorAll('input, textarea')).toHaveLength(0);
  });

  it('профиль не прочитался: видна причина, «Повторить» читает снова', async () => {
    load.mockRejectedValueOnce(new Error('сеть')).mockResolvedValue({ fullName: 'Марина Соколова' });
    await open();
    expect(text()).toContain('Контакты не загрузились');
    click(view!.container.querySelector('button')!);
    await flush();
    expect(text()).toContain('Марина Соколова');
  });
});
