import { readBoundedBytes } from './boundedBody';
import type { WorkdayDetailResponse } from './detailFetch';
import { fetchPublicHops, siteRobots } from './publicSiteFetch';

/** Кодировка из заголовка или `<meta>`: часть российских сайтов отдаёт windows-1251. */
export function decodePage(body: Uint8Array, contentType: string | null): string {
  const head = new TextDecoder('latin1').decode(body.subarray(0, 4_096));
  const label =
    /charset=["']?([\w-]+)/i.exec(contentType ?? '')?.[1] ??
    /<meta[^>]*charset=["']?([\w-]+)/i.exec(head)?.[1];
  try {
    return new TextDecoder(label).decode(body);
  } catch {
    return new TextDecoder().decode(body);
  }
}

/**
 * B886: страница вакансии на сайте компании. Адрес пришёл с чужого сайта: хост проверяется на
 * каждом переходе, а запрет в robots.txt останавливает чтение до запроса.
 */
export async function fetchJobPage(
  url: string,
  headers: Readonly<Record<string, string>>,
  timeoutMs: number,
): Promise<WorkdayDetailResponse> {
  const policy = await siteRobots.policyFor(url);
  if (policy.verdict === 'disallowed') return { status: 0, disallowed: true };
  const pace = policy.crawlDelaySeconds ? { crawlDelayMs: policy.crawlDelaySeconds * 1_000 } : {};
  const res = await fetchPublicHops(url, { headers, signal: AbortSignal.timeout(timeoutMs) });
  if (!res.ok) {
    await res.body?.cancel().catch(() => undefined);
    return { status: res.status, ...pace };
  }
  const payload = decodePage(await readBoundedBytes(res), res.headers.get('content-type'));
  return { status: res.status, payload, ...pace };
}
