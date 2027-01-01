import type { CabinetLanguage } from '../../shared/i18n/language';

export type SecretKind = 'code' | 'link';
export type ClaimState = 'waiting' | 'review' | 'found' | 'conflict' | 'closed';
/** `access` — письмо с кодом или ссылкой входа: в кабинете код и адреса ссылок закрыты. */
export type LetterKind = 'letter' | 'access';
export type ForwardMode = 'none' | 'full' | 'notice';

export interface Mailbox {
  readonly candidateId: string;
  readonly address: string;
  /** Подтверждённая личная почта; после смены входа администратором остаётся прежней. */
  readonly personalEmail: string;
  readonly language: CabinetLanguage;
  readonly locked: boolean;
}
export interface SiteAccount {
  readonly id: string;
  readonly host: string;
  readonly company: string;
  readonly senderDomain: string | null;
  readonly createdAt: string;
}
export interface MailClaim {
  readonly id: string;
  readonly candidateId: string;
  readonly deviceHash: string;
  readonly host: string;
  readonly company: string;
  readonly platform: string;
  readonly state: ClaimState;
  readonly senderDomain: string | null;
  readonly secret: { readonly kind: SecretKind; readonly value: string } | null;
  readonly letterId: string | null;
  readonly createdAt: string;
  readonly expiresAt: string;
}
export type NewClaim = Pick<MailClaim, 'candidateId' | 'deviceHash' | 'host' | 'company' | 'platform'>;
export interface LetterContent {
  readonly fromAddress: string | null;
  readonly fromName: string;
  readonly replyTo: string | null;
  readonly subject: string;
  readonly text: string;
  readonly attachments: readonly string[];
}
export interface MailLetter extends LetterContent {
  readonly id: string;
  readonly kind: LetterKind;
  readonly verified: boolean;
  readonly accountId: string | null;
  readonly receivedAt: string;
}
export interface NewLetter {
  readonly candidateId: string;
  readonly rawHash: string;
  readonly kind: LetterKind;
  readonly verified: boolean;
  readonly accountId: string | null;
  readonly content: LetterContent;
  /** Стирается после пересылки целиком; остальные хранятся 30 дней, чтобы вложения не пропали. */
  readonly raw: Buffer;
  readonly receivedAt: Date;
  readonly forward: ForwardMode;
  readonly forwardAfter: Date;
}
export interface DueForward {
  readonly letterId: string;
  readonly candidateId: string;
  readonly mode: 'full' | 'notice';
  readonly attempts: number;
  readonly raw: Buffer | null;
}
/** Какая именно пересылка взята: пока она шла, кандидат мог подтвердить отправителя, и письмо ждёт уже новой. */
export type TakenForward = Pick<DueForward, 'letterId' | 'mode' | 'attempts'>;
export interface ClaimUpdate {
  readonly claimId: string;
  readonly state: 'review' | 'found' | 'conflict';
  readonly senderDomain: string | null;
  readonly secret: MailClaim['secret'];
}
/**
 * `stored_text` — на сервере нет места для исходников, сохранён текст; `full` — места нет, а письмо
 * надо переслать целиком: не сохранено ничего, отправитель повторит.
 */
export type SaveOutcome = 'stored' | 'stored_text' | 'duplicate' | 'full';
export interface MailUsage {
  readonly letters: number;
  readonly textBytes: number;
}

/** Хранилище писем. Где оно стоит, решает настройка; остальной код знает только этот список действий. */
export interface CandidateMailStore {
  mailbox(candidateId: string): Promise<Mailbox | null>;
  mailboxByAddress(address: string): Promise<Mailbox | null>;
  openMailbox(input: Omit<Mailbox, 'address' | 'locked'> & { readonly displayName: string | null }, now: Date): Promise<Mailbox>;
  /** Новая личная почта и язык; у закрытых писем почта не меняется. */
  refreshMailbox(candidateId: string, personalEmail: string, language: CabinetLanguage): Promise<void>;

  createClaim(claim: NewClaim, now: Date, expiresAt: Date): Promise<MailClaim>;
  claim(candidateId: string, claimId: string): Promise<MailClaim | null>;
  /** Все заявки, что ещё хранятся, вместе с закрытыми: для выгрузки. */
  claims(candidateId: string): Promise<readonly MailClaim[]>;
  openClaims(candidateId: string, now: Date): Promise<readonly MailClaim[]>;
  /** Отправитель подтверждён: код получает приложение. Если оно код не использует, письмо целиком уйдёт в `forwardAfter`. */
  acceptReview(candidateId: string, claimId: string, now: Date, forwardAfter: Date): Promise<boolean>;
  /** Закрывает заявку и стирает код; `created` записывает аккаунт. */
  finishClaim(claim: MailClaim, created: boolean, now: Date): Promise<void>;

  accounts(candidateId: string): Promise<readonly SiteAccount[]>;
  deleteAccount(candidateId: string, accountId: string): Promise<boolean>;

  /**
   * Сколько писем пришло с `since` и сколько байт занимают тексты всего ящика. Подтверждённые и
   * неподтверждённые считаются отдельно: поток подделок не вытесняет настоящие письма.
   */
  usage(candidateId: string, since: Date, verified: boolean): Promise<MailUsage>;
  /** Письмо и решение по заявкам пишутся вместе. */
  saveLetter(letter: NewLetter, updates: readonly ClaimUpdate[], now: Date): Promise<SaveOutcome>;
  /** Последние письма для кабинета; `all` — все до одного, для выгрузки. */
  letters(candidateId: string, scope?: 'recent' | 'all'): Promise<readonly MailLetter[]>;
  deleteLetter(candidateId: string, letterId: string, now: Date): Promise<boolean>;

  /** Берёт письма к пересылке и сразу отодвигает срок: второй процесс то же письмо не возьмёт. */
  takeForwards(now: Date, retryAt: Date, limit: number): Promise<readonly DueForward[]>;
  /** Действует, только если письмо всё ещё ждёт той же пересылки. */
  finishForward(due: TakenForward, sent: boolean): Promise<void>;
  retryForward(due: TakenForward, retryAt: Date): Promise<void>;
  /** Стирает просроченные коды, исходники и старые письма. */
  expire(now: Date): Promise<void>;

  lock(candidateId: string, now: Date): Promise<void>;
  /** `false` — код уже выдан меньше минуты назад или исчерпан суточный предел: иначе код можно подобрать. */
  startUnlock(candidateId: string, codeHash: string, now: Date, expiresAt: Date): Promise<boolean>;
  finishUnlock(candidateId: string, codeHash: string, personalEmail: string, now: Date): Promise<boolean>;

  /** Записывает новую пробу; `false` — прежняя отправлена позже `previousBefore`, её взял другой процесс. */
  startProbe(probeId: string, now: Date, previousBefore: Date, alertAfter: Date): Promise<boolean>;
  /** Номер пробы, о которой пора сообщить. До `retryAt` второй процесс её не возьмёт. */
  takeMissingProbe(now: Date, retryAt: Date): Promise<string | null>;
  /** Проба дошла или о ней сообщили; действует только на последнюю. */
  settleProbe(probeId: string): Promise<void>;

  purge(candidateId: string): Promise<void>;
  close(): Promise<void>;
}
