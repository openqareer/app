import list from '../../shared/formTunnelHosts.json';

interface Group {
  readonly domains?: readonly string[];
  readonly hosts?: readonly string[];
}

export interface FormsTunnelHosts {
  readonly domains: readonly string[];
  readonly hosts: readonly string[];
}

/**
 * The platforms the app opens through the forms proxy right now. `disabled` is
 * the server switch: `all` or platform names; a platform left out goes direct.
 */
export function enabledFormHosts(disabled: string): FormsTunnelHosts | null {
  const off = disabled.split(/[\s,]+/).filter(Boolean);
  if (off.includes('all')) return null;
  const platforms = Object.entries(list.platforms as Record<string, Group>)
    .filter(([name]) => !off.includes(name))
    .map(([, group]) => group);
  if (platforms.length === 0) return null;
  const groups: readonly Group[] = [...platforms, list.checks];
  return {
    domains: groups.flatMap((group) => group.domains ?? []),
    hosts: groups.flatMap((group) => group.hosts ?? []),
  };
}
