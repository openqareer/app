// @vitest-environment jsdom
import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SentMaterials } from '../../../../shared/sentMaterials';
import { click, mount, press, type Mounted } from '../kit/testDom';
import { downloadSentResume, readSentMaterials } from './data/sentMaterialsApi';
import { SentMaterialsLine } from './SentMaterialsLine';

vi.mock('./data/sentMaterialsApi', () => ({
  readSentMaterials: vi.fn(),
  downloadSentResume: vi.fn(async () => undefined),
}));

const LETTER = 'Добрый день.\nГотов обсудить платформу.';
let view: Mounted | null = null;

afterEach(() => {
  view?.unmount();
  vi.clearAllMocks();
});

async function show(materials: SentMaterials): Promise<HTMLElement> {
  vi.mocked(readSentMaterials).mockResolvedValue(materials);
  view = mount(<SentMaterialsLine applicationId="a1" />);
  await act(async () => Promise.resolve());
  return view.container as HTMLElement;
}

const buttons = (root: HTMLElement) =>
  [...root.querySelectorAll('button.row-act')] as HTMLElement[];

describe('SentMaterialsLine (B963)', () => {
  it('ничего не уходило — строки нет', async () => {
    const root = await show({ letter: null, resume: null });
    expect(root.textContent).toBe('');
  });

  it('ушло только письмо — ссылка одна, окно показывает его текст и закрывается по Escape', async () => {
    const root = await show({ letter: { body: LETTER }, resume: null });
    expect(buttons(root).map((item) => item.textContent)).toEqual(['письмо']);
    const [link] = buttons(root);
    link!.focus();
    click(link!);
    const dialog = document.querySelector('.v4-text-dlg[role=dialog]') as HTMLElement;
    expect(dialog.textContent).toContain(LETTER);
    press(dialog, 'Escape');
    expect(document.querySelector('.v4-text-dlg')).toBeNull();
    expect(document.activeElement).toBe(link);
  });

  it('резюме скачивает файл отправленного отклика', async () => {
    const root = await show({ letter: { body: LETTER }, resume: { documentId: 'doc-7' } });
    expect(root.textContent).toContain('письмо · резюме');
    click(buttons(root)[1]!);
    expect(downloadSentResume).toHaveBeenCalledWith('doc-7');
  });
});
