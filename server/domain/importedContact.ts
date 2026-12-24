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

const filled = (contact: Contact | undefined) =>
  Object.fromEntries(
    Object.entries(contact ?? {}).filter(([, value]) => value !== undefined && value !== ''),
  ) as Contact;

/**
 * B949: площадка дополняет контакты, но не стирает их. При обновлении (`profileLeads`, B951)
 * заполненное в профиле важнее; при замене источника важнее новое, а чего в нём нет, остаётся.
 * Ссылка уходит из списка, только если тот же адрес уже стоит в других контактах.
 */
export function keptContact(
  previous: ResumeCandidateInput | undefined,
  next: ResumeCandidateInput,
  profileLeads: boolean,
): ResumeCandidateInput {
  if (!previous?.contact) return next;
  const own = filled(previous.contact);
  const given = filled(next.contact);
  const [first, second] = profileLeads ? [own, given] : [given, own];
  const contact = { ...second, ...first };
  const fields = [contact.telegram, contact.linkedinUrl].filter((link) => link !== undefined);
  const known = new Set(fields.map(addressKey));
  const links = [...(first.links ?? []), ...(second.links ?? [])].filter((link) => {
    const key = addressKey(link);
    return known.has(key) ? false : Boolean(known.add(key));
  });
  const merged = { ...next, contact: { ...contact, links: links.slice(0, MAX_LINKS) } };
  if (!profileLeads || !own.location) return merged;
  const { locationOrigin: _source, ...rest } = merged;
  return previous.locationOrigin ? { ...rest, locationOrigin: previous.locationOrigin } : rest;
}
