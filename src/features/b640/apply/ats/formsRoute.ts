import { apiFetch } from '../../../coach/apiClient';
import type { TunnelConfig } from '../../../../services/desktop/desktopBridge';

/** B1011: how employer forms are opened right now. The app itself picks by the form's host. */
export type FormsRoute =
  | { readonly state: 'off' }
  | { readonly state: 'unavailable' }
  | {
      readonly state: 'on';
      readonly config: TunnelConfig;
      readonly domains: readonly string[];
      readonly hosts: readonly string[];
    };

type Bootstrap = TunnelConfig & { domains: string[]; hosts: string[] };

export async function formsRoute(): Promise<FormsRoute> {
  try {
    const response = await apiFetch('/api/v1/candidate/forms-tunnel');
    if (response.status === 404) return { state: 'off' };
    if (!response.ok) return { state: 'unavailable' };
    const { data } = (await response.json()) as { data: Bootstrap | null };
    if (!data) return { state: 'off' };
    const { domains, hosts, ...config } = data;
    return { state: 'on', config, domains, hosts };
  } catch {
    return { state: 'unavailable' };
  }
}

/** A count only: a refusal to report it changes nothing for the candidate. */
export async function reportRefusal(
  platform: string,
  reason: 'captcha' | 'not_opened',
): Promise<void> {
  await apiFetch('/api/v1/candidate/forms-tunnel/refused', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ platform, reason }),
  }).catch(() => undefined);
}
