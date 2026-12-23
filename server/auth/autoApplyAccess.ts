import type { ServerConfig } from '../config';
import { cabinetB640Enabled, usernameListed } from './cabinetB640Access';

export type AutoApplyConfig = Pick<ServerConfig, 'cabinetB640Usernames' | 'autoApplyUsernames'>;

/**
 * B922: автоотклики уходят из приложения только у имён из `OPENQAREER_AUTO_APPLY_USERNAMES`
 * (по умолчанию ни у кого) и только в новом кабинете.
 */
export function autoApplyEnabled(
  config: AutoApplyConfig,
  username: string | null | undefined,
): boolean {
  return usernameListed(config.autoApplyUsernames, username) && cabinetB640Enabled(config, username);
}
