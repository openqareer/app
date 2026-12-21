import { describe, expect, it } from 'vitest';
import { EXTERNAL_EVIDENCE_PROVIDERS } from './companyDirectorySources';
import { readerFingerprint } from './registryFingerprint';

describe('отпечаток читающего кода реестра (B901)', () => {
  it('другой состав списка провайдеров со свидетельством даёт другой отпечаток', () => {
    const more = new Set([...EXTERNAL_EVIDENCE_PROVIDERS, 'новый']);
    expect(readerFingerprint(more)).not.toBe(readerFingerprint());
    expect(readerFingerprint(new Set(EXTERNAL_EVIDENCE_PROVIDERS))).toBe(readerFingerprint());
  });
});
