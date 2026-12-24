import { t } from '../../shared/i18n/t';

export function safeHttpsUrl(value: string): string {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url.toString() : '';
  } catch {
    return '';
  }
}

export function publicSourceLabel(name?: string, sourceId?: string): string {
  const value = (name ?? '').trim();
  if (/\b(pool|account|node|proxy|crawler)\b/iu.test(value)) {
    const linkedin = /linkedin/iu.test(value) || sourceId === 'linkedin';
    return linkedin ? 'LinkedIn' : t('Публичный источник');
  }
  if (value) return value;
  if (sourceId === 'linkedin') return 'LinkedIn';
  return sourceId === 'hh' ? 'hh.ru' : t('Источник неизвестен');
}
