import { legalPath } from '../../shared/legalRegistry';
import { requestLanguage } from '../i18n/requestLanguage';

/** Письма уходят с адреса сайта, поэтому ссылка на политику не зависит от окружения. */
const POLICY_URL = `https://openqareer.com${legalPath('privacy')}`;
/** Политика пока есть только на русском: письмо на английском так и говорит. */
const LABELS = {
  ru: 'Политика обработки персональных данных',
  en: 'Privacy policy (in Russian)',
} as const;

function label(): string {
  return LABELS[requestLanguage()];
}

export function privacyFooterText(): string {
  return `${label()}: ${POLICY_URL}`;
}

export function privacyFooterHtml(): string {
  return `<p style="margin:12px 0 0;color:#60736e;font-size:13px;line-height:1.5"><a href="${POLICY_URL}" style="color:#2f6f62">${label()}</a></p>`;
}
