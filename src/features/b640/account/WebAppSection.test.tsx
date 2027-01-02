// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WebAppSection } from './DeviceSettingsSection';

const AGENTS = [
  ['Windows', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'Приложение для Windows', 'windows.exe'],
  ['Mac', 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'Приложение для Mac', 'macos.dmg'],
  ['телефон', 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0)', 'Приложение для Mac', 'macos.dmg'],
] as const;

describe('«Обновления» на сайте', () => {
  let box: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    box = document.body.appendChild(document.createElement('div'));
    root = createRoot(box);
  });

  afterEach(() => {
    act(() => root.unmount());
    box.remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it.each(AGENTS)('%s: своя подпись и свой файл', (_system, agent, label, file) => {
    vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(agent);
    act(() => root.render(<WebAppSection />));
    const link = box.querySelector('a');
    expect(link?.closest('.set-row')?.textContent).toBe(`${label}Скачать`);
    expect(link?.getAttribute('href')).toBe(`/downloads/openqareer-${file}`);
  });
});
