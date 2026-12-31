import { describe, expect, it } from 'vitest';
import list from '../../shared/formTunnelHosts.json';

// A bare storage endpoint serves everyone's buckets by path: only a named bucket is allowed.
const SHARED = /^(s3[.-][a-z0-9.-]*amazonaws\.com|storage\.googleapis\.com)$|^s3\.amazonaws\.com$/;

describe('forms tunnel host list', () => {
  it('names no storage endpoint shared by all its customers', () => {
    const names = [...Object.values(list.platforms), list.checks].flatMap(
      (entry: { domains?: string[]; hosts?: string[] }) => [
        ...(entry.domains ?? []),
        ...(entry.hosts ?? []),
      ],
    );
    expect(names.filter((name) => SHARED.test(name))).toEqual([]);
  });
});
