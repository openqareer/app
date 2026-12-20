import { t } from '../../../../../shared/i18n/t';
import type { ApplyTarget } from '../../../../../shared/applyTarget';

export interface ApplyContact {
  readonly label: string;
  readonly text: string;
  readonly href: string;
}

const EMAIL = /^[^\s@?#&]+@[^\s@?#&]+\.[^\s@?#&]+$/u;
const TELEGRAM_NAME = /^\w{3,32}$/u;

function mailContact(email: string, title: string): ApplyContact | null {
  if (!EMAIL.test(email)) return null;
  const href = `mailto:${email}?subject=${encodeURIComponent(title)}`;
  return { label: t('Почта для отклика'), text: email, href };
}

function telegramContact(formUrl: string): ApplyContact | null {
  const url = URL.canParse(formUrl) ? new URL(formUrl) : null;
  if (url?.protocol !== 'https:' || url.hostname !== 't.me') return null;
  const name = url.pathname.slice(1);
  const text = TELEGRAM_NAME.test(name) ? `@${name}` : url.href;
  return { label: t('Контакт в Telegram'), text, href: url.href };
}

/**
 * Почта или контакт из цели отклика (B787-4). Пост Telegram без отдельного контакта сюда не
 * попадает: на него ведёт «Открыть вакансию».
 */
export function contactOf(destination: ApplyTarget | null, title: string): ApplyContact | null {
  if (destination?.channel === 'email') return mailContact(destination.email ?? '', title);
  const named = destination?.channel === 'telegram' && destination.origin === 'text';
  return named ? telegramContact(destination.formUrl) : null;
}
