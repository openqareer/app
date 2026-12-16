import { endLinkedInProtectedRoute, startLinkedInProtectedRoute } from './linkedinProtectedRoute';

/**
 * One dialog's hold on the shared route (B868): however many retries it makes
 * it keeps one, and a route that comes up after the dialog closed is returned
 * at once — nobody else would ever release it.
 */
export function createRouteHold(
  start: () => ReturnType<typeof startLinkedInProtectedRoute> = startLinkedInProtectedRoute,
  end: () => Promise<void> = endLinkedInProtectedRoute,
) {
  let held = false;
  let closed = false;
  return {
    open(): void {
      closed = false;
    },
    /** `false` — the dialog closed meanwhile, no window may be opened. */
    async raise(): Promise<boolean> {
      const route = await start();
      if (closed) {
        if (route.tunnelActive) await end();
        return false;
      }
      if (route.tunnelActive) {
        if (held) await end();
        held = true;
      }
      return true;
    },
    release(): void {
      closed = true;
      if (!held) return;
      held = false;
      void end();
    },
  };
}
