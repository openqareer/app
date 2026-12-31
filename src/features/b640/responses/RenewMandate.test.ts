import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ getAccountCapabilityConsents: vi.fn() }));
vi.mock('../../account/accountCapabilityConsentApi', () => api);
const { mandateState } = await import('./RenewMandate');

const accepted = (versions: readonly string[], revokedAt: string | null = null) =>
  versions.map((version) => ({
    capability: 'actions_on_behalf',
    versionId: `actions_on_behalf-${version}`,
    revokedAt,
  }));

describe('B965: когда согласие мешает автооткликам', () => {
  beforeEach(() => vi.resetAllMocks());

  it.each([
    ['v1.0', accepted(['v1.0']), true, false],
    ['v1.1', accepted(['v1.1']), true, false],
    ['v1.2 разрешает отправку без нажатия', accepted(['v1.2']), false, true],
    ['v1.3', accepted(['v1.3']), false, true],
    ['v1.4', accepted(['v1.4']), false, false],
    ['v1.1 рядом с v1.3', accepted(['v1.1', 'v1.3']), false, true],
    ['редакция новее этой страницы', accepted(['v9.9']), false, false],
    ['отозвано', accepted(['v1.1'], '2026-12-21T10:00:00.000Z'), false, false],
    ['не давали', [], false, false],
  ])('%s', async (_name, consents, outdated, lacksTerms) => {
    api.getAccountCapabilityConsents.mockResolvedValue(consents);
    expect(await mandateState()).toEqual({ outdated, lacksTerms });
  });
});
