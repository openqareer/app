import type { InterfaceLanguage } from '../../../../shared/i18n/language';
import { apiFetch, readData } from '../../coach/apiClient';

export async function saveInterfaceLanguage(language: InterfaceLanguage): Promise<void> {
  await readData<{ language: InterfaceLanguage }>(
    await apiFetch('/api/v1/account/interface-language', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ language }),
    }),
  );
}
