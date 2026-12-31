import type { CabinetLanguage } from '../../shared/i18n/language';
import type { MailSeal } from './mailSeal';
import type { ClaimState, LetterContent, LetterKind, Mailbox, MailClaim, MailLetter, SecretKind, SiteAccount } from './mailStore';

/** PostgreSQL отдаёт время как `Date`, SQLite — как число миллисекунд. */
type Moment = Date | number;

export interface BoxRow {
  readonly candidate_id: string;
  readonly address_sealed: string;
  readonly personal_email_sealed: string;
  readonly language: string;
  readonly locked_at: Moment | null;
}
export interface AccountRow {
  readonly id: string;
  readonly host: string;
  readonly company: string;
  readonly sender_domain: string | null;
  readonly created_at: Moment;
}
export interface ClaimRow {
  readonly id: string;
  readonly candidate_id: string;
  readonly device_hash: string;
  readonly host: string;
  readonly company: string;
  readonly platform: string;
  readonly state: ClaimState;
  readonly sender_domain: string | null;
  readonly secret_kind: SecretKind | null;
  readonly secret_sealed: string | null;
  readonly letter_id: string | null;
  readonly created_at: Moment;
  readonly expires_at: Moment;
}
export interface LetterRow {
  readonly id: string;
  readonly kind: LetterKind;
  readonly verified: boolean | number;
  readonly account_id: string | null;
  readonly content_sealed: string;
  readonly received_at: Moment;
}

const iso = (value: Moment): string => new Date(value).toISOString();

export function mailboxOf(row: BoxRow | undefined, seal: MailSeal): Mailbox | null {
  if (!row) return null;
  const owner = row.candidate_id;
  return {
    candidateId: owner,
    address: seal.open(row.address_sealed, `address:${owner}`),
    personalEmail: seal.open(row.personal_email_sealed, `email:${owner}`),
    language: row.language as CabinetLanguage,
    locked: row.locked_at !== null,
  };
}

export function claimOf(row: ClaimRow, seal: MailSeal): MailClaim {
  return {
    id: row.id,
    candidateId: row.candidate_id,
    deviceHash: row.device_hash,
    host: row.host,
    company: row.company,
    platform: row.platform,
    state: row.state,
    senderDomain: row.sender_domain,
    secret: row.secret_kind && row.secret_sealed ? { kind: row.secret_kind, value: seal.open(row.secret_sealed, `claim:${row.id}`) } : null,
    letterId: row.letter_id,
    createdAt: iso(row.created_at),
    expiresAt: iso(row.expires_at),
  };
}

export function letterOf(row: LetterRow, seal: MailSeal): MailLetter {
  return {
    ...(JSON.parse(seal.open(row.content_sealed, `letter:${row.id}`)) as LetterContent),
    id: row.id,
    kind: row.kind,
    verified: Boolean(row.verified),
    accountId: row.account_id,
    receivedAt: iso(row.received_at),
  };
}

export function accountOf(row: AccountRow): SiteAccount {
  return { id: row.id, host: row.host, company: row.company, senderDomain: row.sender_domain, createdAt: iso(row.created_at) };
}
