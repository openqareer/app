// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';

const desktop = vi.hoisted(() => ({
  invokeDesktopCommand: vi.fn(),
  isTauriEnvironment: vi.fn(() => true),
}));
vi.mock('../../../../services/desktop/desktopBridge', () => desktop);
const scan = vi.hoisted(() => vi.fn());
vi.mock('../../responses/data/chatForms', () => ({ scanHhChatsNow: scan }));

const { HH_CHATS_SCANNED_EVENT, runHhChatScanOnce } = await import('./hhChatScanPoller');

afterEach(() => vi.clearAllMocks());

describe('B947 фоновое чтение чатов', () => {
  it('не трогает занятое окно hh.ru', async () => {
    desktop.invokeDesktopCommand.mockResolvedValue(false);
    await runHhChatScanOnce();
    expect(scan).not.toHaveBeenCalled();
  });

  it('читает чаты и сообщает открытому экрану о новом', async () => {
    desktop.invokeDesktopCommand.mockResolvedValue(true);
    scan.mockResolvedValue(true);
    const seen = vi.fn();
    window.addEventListener(HH_CHATS_SCANNED_EVENT, seen);
    await runHhChatScanOnce();
    expect(scan).toHaveBeenCalledTimes(1);
    expect(seen).toHaveBeenCalledTimes(1);
    window.removeEventListener(HH_CHATS_SCANNED_EVENT, seen);
  });
});
