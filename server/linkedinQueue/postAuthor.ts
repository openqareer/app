import type { LinkedinPostAuthor } from '../../shared/b640FeedComments';

export interface AuthorContact {
  readonly linkedinUrl: string | null;
  readonly fullName: string;
  readonly roleTitle: string;
  readonly companyName: string;
}

export type AuthorOf = (postUrl: string | null) => LinkedinPostAuthor | null;

function segment(url: string | null, root: 'posts' | 'in'): string | null {
  if (!url) return null;
  try {
    const [first, second] = new URL(url).pathname.split('/').filter(Boolean);
    if (first !== root || !second) return null;
    return decodeURIComponent(second).toLowerCase() || null;
  } catch {
    return null;
  }
}

/** Имя профиля из адреса поста `linkedin.com/posts/<имя>_…`; у других адресов его нет. */
export function postVanity(postUrl: string | null): string | null {
  return segment(postUrl, 'posts')?.split('_')[0] || null;
}

/**
 * B876: автор принесённого поста — только тот, кто уже есть среди связей кандидата.
 * LinkedIn не читается: имя берётся из адреса поста.
 */
export function authorResolver(contacts: readonly AuthorContact[]): AuthorOf {
  const byVanity = new Map<string, LinkedinPostAuthor>();
  for (const contact of contacts) {
    const vanity = segment(contact.linkedinUrl, 'in');
    const name = contact.fullName.trim();
    if (!vanity || !name) continue;
    byVanity.set(vanity, {
      name,
      roleTitle: contact.roleTitle.trim(),
      companyName: contact.companyName.trim(),
    });
  }
  return (postUrl) => {
    const vanity = postVanity(postUrl);
    return (vanity && byVanity.get(vanity)) || null;
  };
}
