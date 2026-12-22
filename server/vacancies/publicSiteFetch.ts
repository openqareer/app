import { isPublicHost, resolvesPublic } from '../connectors/publicHost';
import { publicFetch as fetch, publicWebFetch } from '../connectors/publicFetch';
import { readBoundedText } from '../connectors/readBoundedJson';
import { withRequestTimeout } from './requestTimeout';
import { RobotsPolicyLoader } from './robotsPolicyLoader';

const MAX_CORPORATE_REDIRECTS = 3;
const REDIRECT_STATUSES: ReadonlySet<number> = new Set([301, 302, 303, 307, 308]);

/** Directory-sourced URL: the host must be public and resolve to public addresses. */
export async function isPublicTarget(raw: string | URL): Promise<boolean> {
  try {
    const url = new URL(raw);
    return isPublicHost(url) && (await resolvesPublic(url.hostname));
  } catch {
    return false;
  }
}

/** fetch() with redirects followed by hand, each hop re-checked as public; no https→http downgrade. */
export async function fetchPublicHops(url: string, init: RequestInit): Promise<Response> {
  let current = new URL(url);
  for (let hop = 0; ; hop += 1) {
    if (!(await isPublicTarget(current))) throw new Error('company_site_host_not_public');
    // Сайт компании может быть на http: проверки те же, кроме требования https.
    const send = current.protocol === 'https:' ? fetch : publicWebFetch;
    const response = await send(current, { ...init, redirect: 'manual' });
    if (!REDIRECT_STATUSES.has(response.status)) return response;
    const location = response.headers.get('location');
    await response.body?.cancel();
    if (!location || hop >= MAX_CORPORATE_REDIRECTS)
      throw new Error('company_site_redirect_rejected');
    const next = new URL(location, current);
    if (current.protocol === 'https:' && next.protocol !== 'https:')
      throw new Error('company_site_redirect_rejected');
    current = next;
  }
}

const ROBOTS_TIMEOUT_MS = 8_000;
const MAX_ROBOTS_BYTES = 256_000;

/** Правила обхода сайтов компаний, чей второй адрес движок сам не проверяет. */
export const siteRobots = new RobotsPolicyLoader({
  fetchRobots: (url) =>
    withRequestTimeout(ROBOTS_TIMEOUT_MS, async (signal) => {
      const response = await fetchPublicHops(url, { signal });
      if (response.ok) {
        return { status: response.status, body: await readBoundedText(response, MAX_ROBOTS_BYTES) };
      }
      await response.body?.cancel();
      return { status: response.status, body: null };
    }),
});
