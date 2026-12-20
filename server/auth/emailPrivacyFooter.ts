import { legalPath } from '../../shared/legalRegistry';
import { localizedPath } from '../../shared/siteLanguages';
import { requestLanguage } from '../i18n/requestLanguage';

/** Письма уходят с адреса сайта, поэтому ссылка на политику не зависит от окружения. */
const ORIGIN = 'https://openqareer.com';
const POLICIES = {
  ru: { label: 'Политика обработки персональных данных', url: `${ORIGIN}${legalPath('privacy')}` },
  en: {
    label: 'Privacy policy',
    url: `${ORIGIN}${localizedPath(legalPath('privacy'), 'en')}`,
  },
} as const;

function policy() {
  return POLICIES[requestLanguage()];
}

export function privacyFooterText(): string {
  const { label, url } = policy();
  return `${label}: ${url}`;
}

export function privacyFooterHtml(): string {
  const { label, url } = policy();
  return `<p style="margin:12px 0 0;color:#60736e;font-size:13px;line-height:1.5"><a href="${url}" style="color:#2f6f62">${label}</a></p>`;
}
