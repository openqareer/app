import { describe, expect, it, vi } from 'vitest';
import type { OwnerTelegramOutcome } from './ownerTelegram';
import { createStorageFullAlert } from './storageFullAlert';

const HOUR = 60 * 60_000;
const sent: OwnerTelegramOutcome = { status: 'sent', httpStatus: 200, messageId: 1 };

function setup(outcome: OwnerTelegramOutcome = sent) {
  let at = 1_000_000_000;
  const notify = vi.fn(async () => outcome);
  const log = { error: vi.fn() };
  const alert = createStorageFullAlert({ notify, log, now: () => at });
  return { alert, notify, log, pass: (ms: number) => (at += ms) };
}

describe('B972: одно сообщение владельцу об отказе записи', () => {
  it('поток отказов даёт одно сообщение за 6 часов', async () => {
    const { alert, notify, pass } = setup();
    await Promise.all([alert(), alert(), alert()]);
    pass(6 * HOUR - 1);
    await alert();
    expect(notify).toHaveBeenCalledTimes(1);
    pass(1);
    await alert();
    expect(notify).toHaveBeenCalledTimes(2);
  });

  it('неотправленное сообщение повторяется через час, а не на каждый отказ', async () => {
    const { alert, notify, log, pass } = setup({ status: 'failed', reason: 'network' });
    await alert();
    await alert();
    expect(notify).toHaveBeenCalledTimes(1);
    pass(HOUR);
    await alert();
    expect(notify).toHaveBeenCalledTimes(2);
    expect(log.error).toHaveBeenCalledWith(
      { status: 'failed', reason: 'network' },
      'storage-full-alert-not-sent',
    );
  });
});
