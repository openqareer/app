import { describe, expect, it, vi } from 'vitest';
import { createRouteHold } from './linkedinRouteHold';

function setup() {
  let resolve: () => void = () => undefined;
  const start = vi.fn(
    () =>
      new Promise<{ probe: null; tunnelActive: boolean }>((done) => {
        resolve = () => done({ probe: null, tunnelActive: true });
      }),
  );
  const end = vi.fn(async () => undefined);
  const hold = createRouteHold(start, end);
  return { hold, end, arrive: () => resolve() };
}

describe('the sign-in dialog’s hold on the route', () => {
  it('is returned at once when the dialog closed while the route was coming up', async () => {
    const { hold, end, arrive } = setup();
    const raising = hold.raise();
    hold.release();
    arrive();
    await expect(raising).resolves.toBe(false);
    expect(end).toHaveBeenCalledOnce();
  });

  it('stays one hold across retries and is returned once', async () => {
    const { hold, end, arrive } = setup();
    for (let attempt = 0; attempt < 2; attempt += 1) {
      const raising = hold.raise();
      arrive();
      await expect(raising).resolves.toBe(true);
    }
    hold.release();
    hold.release();
    expect(end).toHaveBeenCalledTimes(2);
  });

  it('works again after the dialog is opened once more', async () => {
    const { hold, end, arrive } = setup();
    hold.release();
    hold.open();
    const raising = hold.raise();
    arrive();
    await expect(raising).resolves.toBe(true);
    expect(end).not.toHaveBeenCalled();
  });
});
