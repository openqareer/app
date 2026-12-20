import type { LegalDocSlug } from '../../../shared/legalRegistry';
import type { LegalSection } from './legalContent';
import { CONSENT_EN } from './legalEnConsent';
import { DISCLAIMER_EN } from './legalEnDisclaimer';
import { PRIVACY_EN } from './legalEnPrivacy';
import { TERMS_EN } from './legalEnTerms';

/** English translation of the pack in `legalContent.ts`. The Russian original prevails. */
export const LEGAL_CONTENT_EN: Readonly<Record<LegalDocSlug, readonly LegalSection[]>> = {
  terms: TERMS_EN,
  privacy: PRIVACY_EN,
  consent: CONSENT_EN,
  disclaimer: DISCLAIMER_EN,
};

export interface LegalMetaEn {
  readonly title: string;
  readonly label: string;
  readonly description: string;
}

export const LEGAL_META_EN: Readonly<Record<LegalDocSlug, LegalMetaEn>> = {
  terms: {
    title: 'Terms of Use',
    label: 'Terms',
    description:
      'Rules for accessing and using OpenQareer: account, candidate materials, connecting platforms, restrictions and applicable law.',
  },
  privacy: {
    title: 'Personal Data Processing Policy',
    label: 'Personal data',
    description:
      'Which candidate data OpenQareer processes, on what basis, where it transfers it, how long it stores it and how the data subject can exercise their rights.',
  },
  consent: {
    title: 'Consent to the Processing of Personal Data',
    label: 'Consent',
    description:
      'The text of the consent that a candidate gives when registering with OpenQareer: scope of data, purposes, transfer to recipients and abroad, period of validity and how to withdraw it.',
  },
  disclaimer: {
    title: 'Disclaimer',
    label: 'Disclaimer',
    description:
      'The limits of the OpenQareer service: not a recruitment agency, no guarantee of employment, no action in candidate accounts without confirmation.',
  },
};

export const LEGAL_PAGE_TEXT_EN = {
  notice: 'This document is a translation of the',
  noticeLink: 'Russian original',
  noticeEnd: '. If the two versions differ, the Russian version prevails.',
  version: 'Version',
  published: 'published',
  allDocuments: 'All documents',
  navLabel: 'Legal documents',
} as const;

const MONTHS_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/** `2026-12-20` becomes `20 December 2026`. */
export function formatPublishedAtEn(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number);
  return `${day} ${MONTHS_EN[(month ?? 1) - 1]} ${year}`;
}

export function legalDocumentTitleEn(slug: LegalDocSlug): string {
  return `${LEGAL_META_EN[slug].title} · OpenQareer`;
}
