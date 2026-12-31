import PostalMime from 'postal-mime';
import { htmlToText } from '../vacancies/ownVacancy/htmlScan';
import { isSenderVerified } from './mailSenderCheck';
import { findVerification, type MailLink, type Verification } from './verificationRules';

export interface LetterAttachment {
  readonly name: string;
  readonly contentType: string;
  readonly content: Buffer;
}
export interface ParsedLetter {
  readonly fromAddress: string | null;
  readonly fromName: string;
  readonly fromDomain: string | null;
  readonly replyTo: string | null;
  readonly verified: boolean;
  readonly subject: string;
  readonly text: string;
  readonly attachments: readonly LetterAttachment[];
  readonly verification: Verification;
}

/** Замена письму, которое не удалось разобрать: отправителю не верим, исходник остаётся в хранилище. */
export const UNREADABLE_LETTER: ParsedLetter = {
  fromAddress: null, fromName: '', fromDomain: null, replyTo: null, verified: false, subject: '', text: '', attachments: [],
  verification: { codes: [], links: [], mentionsCode: false, maybeAccess: false },
};

/** Список адресов на 2 МБ разбирается больше секунды; настоящим заголовкам хватает и десятой части. */
const HEADERS_MAX = 256 * 1_024;
const TEXT_MAX = 100_000;
const HTML_MAX = 500_000;
const SUBJECT_MAX = 300;
const LINKS_MAX = 200;
/** Ни атрибуты, ни надпись не переходят через следующий тег `<a`: время разбора растёт с длиной письма, не с её квадратом. */
const ANCHOR = /<a\s([^<>]{0,4000})>((?:(?!<a\s)[\s\S]){0,2000}?)<\/a>/giu;
const HREF = /(?:^|\s)href\s*=\s*(?:"([^"]{1,4000})"|'([^']{1,4000})')/iu;
const PLAIN_URL = /https:\/\/[^\s<>"')\]]{1,2000}/gu;

const oneLine = (value: string, max: number): string =>
  value.replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim().slice(0, max);

function linksOf(html: string, text: string): MailLink[] {
  const anchors = [...html.matchAll(ANCHOR)].slice(0, LINKS_MAX).map((match) => {
    const href = HREF.exec(match[1]);
    return { url: htmlToText(href?.[1] ?? href?.[2] ?? ''), label: htmlToText(match[2]) };
  });
  const plain = [...text.matchAll(PLAIN_URL)].map((match) => ({
    url: match[0].replace(/[.,;:!?]+$/u, ''),
    label: text.slice(Math.max(0, match.index - 80), match.index),
  }));
  return [...anchors, ...plain].slice(0, LINKS_MAX);
}

function addressOf(value: string | undefined): string | null {
  const address = value?.trim().toLowerCase() ?? '';
  return /^[^\s@<>,;"]{1,64}@[a-z0-9.-]{3,190}$/u.test(address) ? address : null;
}

export async function parseLetter(raw: Buffer): Promise<ParsedLetter> {
  const mail = await PostalMime.parse(raw, { attachmentEncoding: 'arraybuffer', maxHeadersSize: HEADERS_MAX });
  // Два «От» — повод не верить ни одному: проверка подписи относится к кому-то из них.
  const senders = mail.headers.filter((header) => header.key.toLowerCase() === 'from').length;
  const fromAddress = senders === 1 ? addressOf(mail.from?.address) : null;
  const fromDomain = fromAddress?.split('@')[1] ?? null;
  const html = (mail.html ?? '').slice(0, HTML_MAX);
  const text = (mail.text?.trim() || htmlToText(html)).slice(0, TEXT_MAX);
  const subject = oneLine(mail.subject ?? '', SUBJECT_MAX);
  return {
    fromAddress,
    fromDomain,
    fromName: oneLine(mail.from?.name ?? '', 120),
    replyTo: mail.replyTo?.length === 1 ? addressOf(mail.replyTo[0].address) : null,
    verified: isSenderVerified(mail.headers, fromDomain),
    subject,
    text,
    attachments: mail.attachments.map((attachment, index) => ({
      name: oneLine(attachment.filename ?? `file-${index + 1}`, 150),
      contentType: attachment.mimeType,
      content: Buffer.from(attachment.content as ArrayBuffer),
    })),
    verification: findVerification({ subject, text, links: linksOf(html, text) }),
  };
}
