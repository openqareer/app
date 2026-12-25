import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ getAccountCapabilityConsents: vi.fn() }));
vi.mock('../../account/accountCapabilityConsentApi', () => api);
const { mandateOutdated } = await import('./RenewMandate');

const accepted = (versions: readonly string[], revokedAt: string | null = null) =>
  versions.map((version) => ({
    capability: 'actions_on_behalf',
    versionId: `actions_on_behalf-${version}`,
    revokedAt,
  }));

describe('B965: когда согласие мешает автооткликам', () => {
  beforeEach(() => vi.resetAllMocks());

  it.each([
    ['v1.0', accepted(['v1.0']), true],
    ['v1.1', accepted(['v1.1']), true],
    ['v1.2 разрешает отправку без нажатия', accepted(['v1.2']), false],
    ['v1.3', accepted(['v1.3']), false],
    ['v1.1 рядом с v1.3', accepted(['v1.1', 'v1.3']), false],
    ['редакция новее этой страницы', accepted(['v9.9']), false],
    ['отозвано', accepted(['v1.1'], '2026-12-21T10:00:00.000Z'), false],
    ['не давали', [], false],
  ])('%s', async (_name, consents, outdated) => {
    api.getAccountCapabilityConsents.mockResolvedValue(consents);
    expect(await mandateOutdated()).toBe(outdated);
  });
});
