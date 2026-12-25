import type { ResumeDraft } from './resumeDraft';

/** Контакты, которые человек мог стереть: площадка не заполняет их снова (B951). */
export const CLEARABLE_CONTACTS = ['email', 'phone', 'telegram', 'location'] as const;
export type ClearableContact = (typeof CLEARABLE_CONTACTS)[number];

/** Пометки о контактах в журнале: служебные, в «Истории» их нет, самих значений в них тоже. */
export const CONTACT_SECTION_PREFIX = 'contact.';

export const contactSection = (field: ClearableContact) => `${CONTACT_SECTION_PREFIX}${field}`;

/** Контакты, которые правка стёрла или вписала заново. */
export function contactMarks(previous: ResumeDraft | undefined, next: ResumeDraft): string[] {
  if (!previous) return [];
  const has = (draft: ResumeDraft, field: ClearableContact) => Boolean(draft.candidate.contact?.[field]?.trim());
  return CLEARABLE_CONTACTS.filter((field) => has(previous, field) !== has(next, field)).map(contactSection);
}

/** Пустые контакты, которые последним стёр сам кандидат. */
export function clearedContacts(
  previous: ResumeDraft | undefined,
  editedTexts: ReadonlySet<string>,
): ReadonlySet<ClearableContact> {
  return new Set(
    CLEARABLE_CONTACTS.filter(
      (field) => editedTexts.has(contactSection(field)) && !previous?.candidate.contact?.[field]?.trim(),
    ),
  );
}
