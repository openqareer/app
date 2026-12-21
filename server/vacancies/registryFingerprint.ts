import { DIRECTORY_COMPANIES_SQL, EXTERNAL_EVIDENCE_PROVIDERS } from './companyDirectorySources';
import { PLACEMENT_READ_FINGERPRINT } from './placementBoardRollout';
import { registryFingerprint } from './registrySnapshot';

/**
 * Версия логики чтения реестра, которая не видна в SQL и константах ниже (`toCompany`, `slimCompany`,
 * фильтры после выборки). Меняешь такую логику — прибавь единицу, старые снимки отбросятся.
 */
export const REGISTRY_READER_VERSION = 1;

/** Подставляется сборкой (`scripts/build-server.mjs`) одной строкой в оба файла: server.mjs и maintenance.mjs. */
declare const __OPENQAREER_REGISTRY_FP__: string | undefined;

/** Отпечаток из исходников: версия, текст выборок и константы допуска досок. Не зависит от имён в сборке. */
export function readerFingerprint(providers: ReadonlySet<string> = EXTERNAL_EVIDENCE_PROVIDERS): string {
  return registryFingerprint(
    [String(REGISTRY_READER_VERSION), DIRECTORY_COMPANIES_SQL, PLACEMENT_READ_FINGERPRINT, [...providers].sort().join(',')],
    {},
  );
}

/** Отпечаток читающей части плюс окружение, от которого зависит выборка. */
export function registryFingerprintNow(environment: Readonly<Record<string, string | undefined>>): string {
  const built = typeof __OPENQAREER_REGISTRY_FP__ === 'string' ? __OPENQAREER_REGISTRY_FP__ : readerFingerprint();
  return registryFingerprint([built], environment);
}
