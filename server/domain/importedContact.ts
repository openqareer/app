import type { ResumeCandidateInput } from './resumeDraft';

type Contact = NonNullable<ResumeCandidateInput['contact']>;

const MAX_LINKS = 20;

/** Один адрес в разных записях: «https://www.site.com/» и «site.com», «@name» и «t.me/name». */
const addressKey = (link: string) =>
  link
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//u, '')
    .replace(/^www\./u, '')
    .replace(/^@/u, 't.me/')
    .replace(/\/+$/u, '');

/**
 * B949: площадка дополняет контакты, но не стирает их: чего в ней нет, остаётся из профиля.
 * Ссылка уходит из списка, только если тот же адрес уже стоит в новых контактах.
 */
export function keptContact(
  previous: ResumeCandidateInput | undefined,
  next: ResumeCandidateInput,
): ResumeCandidateInput {
  const own = previous?.contact;
  if (!own) return next;
  const given = Object.fromEntries(
    Object.entries(next.contact ?? {}).filter(([, value]) => value !== undefined && value !== ''),
  ) as Contact;
  const contact = { ...own, ...given };
  const links = given.links ?? [];
  const known = new Set(
    [...links, contact.telegram, contact.linkedinUrl].filter((link) => link !== undefined).map(addressKey),
  );
  const kept = (own.links ?? []).filter((link) => !known.has(addressKey(link)));
  return { ...next, contact: { ...contact, links: [...links, ...kept].slice(0, MAX_LINKS) } };
}
