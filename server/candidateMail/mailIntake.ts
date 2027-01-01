import { normalizeMailAddress } from './mailAddress';
import { letterFingerprint } from './letterFingerprint';
import { knownSenders } from './mailPlatforms';
import { takeProbe } from './mailProbe';
import { DAY_MS } from './mailRules';
import type { CandidateMailStore, ClaimUpdate, ForwardMode, MailClaim, SaveOutcome, SiteAccount } from './mailStore';
import { parseLetter, UNREADABLE_LETTER, type ParsedLetter } from './parseLetter';
import { withoutSecrets } from './verificationRules';

/** `unknown` — такого адреса нет; `closed` — адрес больше не принимает письма. */
export type IntakeResult = SaveOutcome | 'unknown' | 'closed' | 'overflow';

export interface IntakeDeps {
  readonly store: CandidateMailStore;
  /** Согласие действует и кабинет не удаляется. */
  readonly accepts: (candidateId: string) => boolean;
  readonly sendersOf?: (platform: string) => readonly string[];
  readonly probeAddress?: string | null;
}

const FORWARDED_PER_DAY = 50;
/** Письма от сайтов, где у кандидата есть аккаунт, не вытеснит поток от посторонних. */
const STORED_PER_DAY = { unverified: 50, verified: 200, related: 500 } as const;
const TEXTS_MAX_BYTES = 50_000_000;
const SHORT_TEXT = 1_000;
/** Код приложение забирает само; не забрало — письмо нужно человеку. */
export const ACCESS_FORWARD_DELAY_MS = 10 * 60_000;

const isWithin = (domain: string, parent: string): boolean => domain === parent || domain.endsWith(`.${parent}`);

/** Единственный код или единственная ссылка на тот самый сайт; иначе решает человек. */
function secretFor(claim: MailClaim, letter: ParsedLetter): MailClaim['secret'] {
  const { codes, links } = letter.verification;
  const own = links.filter((link) => new URL(link).host === claim.host);
  if (codes.length === 1) return { kind: 'code', value: codes[0] };
  return codes.length === 0 && own.length === 1 ? { kind: 'link', value: own[0] } : null;
}

function claimUpdates(
  letter: ParsedLetter,
  claims: readonly MailClaim[],
  receivedAt: Date,
  sendersOf: (platform: string) => readonly string[] = knownSenders,
): ClaimUpdate[] {
  const domain = letter.fromDomain;
  if (!letter.verified || !domain) return [];
  return claims.flatMap((claim): ClaimUpdate[] => {
    const secret = secretFor(claim, letter);
    if (!secret || receivedAt.getTime() < Date.parse(claim.createdAt)) return [];
    const known = sendersOf(claim.platform);
    if (known.some((sender) => isWithin(domain, sender))) {
      return [{ claimId: claim.id, state: 'found', senderDomain: domain, secret }];
    }
    // Чей это код, при двух открытых регистрациях с незнакомым отправителем не понять.
    return known.length === 0 && claims.length === 1
      ? [{ claimId: claim.id, state: 'review', senderDomain: domain, secret }]
      : [];
  });
}

function accountsOf(domain: string | null, accounts: readonly SiteAccount[]): SiteAccount[] {
  return domain ? accounts.filter((account) => account.senderDomain === domain || isWithin(account.host, domain)) : [];
}

export async function takeLetter(
  deps: IntakeDeps,
  input: { readonly to: string; readonly raw: Buffer; readonly receivedAt: Date },
  now: Date,
): Promise<IntakeResult> {
  const { store } = deps;
  const address = normalizeMailAddress(input.to);
  if (address && address === deps.probeAddress) return takeProbe(store, input.raw);
  const box = address ? await store.mailboxByAddress(address) : null;
  if (!box) return 'unknown';
  const { candidateId } = box;
  if (!deps.accepts(candidateId)) return 'closed';

  // Письмо, которое не разобрать, сохраняем исходником: ошибка вернула бы его в очередь навсегда.
  const letter = await parseLetter(input.raw).catch(() => UNREADABLE_LETTER);
  const updates = box.locked ? [] : claimUpdates(letter, await store.openClaims(candidateId, now), input.receivedAt, deps.sendersOf);
  const accounts = letter.verified ? accountsOf(letter.fromDomain, await store.accounts(candidateId)) : [];
  // Отправитель, которого кандидат ещё не подтвердил, связанным не считается.
  const isRelated = accounts.length > 0 || updates.some((update) => update.state === 'found');
  const usage = await store.usage(candidateId, new Date(now.getTime() - DAY_MS), letter.verified);
  if (usage.letters >= STORED_PER_DAY[isRelated || updates.length > 0 ? 'related' : letter.verified ? 'verified' : 'unverified']) return 'overflow';

  const { codes, links, mentionsCode, maybeAccess } = letter.verification;
  // Полный ящик хранит начало письма: файл выгрузки остаётся посильным, письмо не теряется.
  const text = usage.textBytes < TEXTS_MAX_BYTES ? letter.text : letter.text.slice(0, SHORT_TEXT);
  const isAccess = codes.length > 0 || links.length > 0;
  const shown = (value: string) => (isAccess || mentionsCode || maybeAccess ? withoutSecrets(value, letter.verification) : value);
  const forward = forwardMode(letter, usage.letters, isRelated);
  return store.saveLetter(
    {
      candidateId,
      rawHash: letterFingerprint(input.raw, letter.verified),
      kind: isAccess ? 'access' : 'letter',
      verified: letter.verified,
      accountId: accounts.length === 1 ? accounts[0].id : null,
      content: {
        fromAddress: letter.fromAddress,
        fromName: letter.fromName,
        replyTo: letter.replyTo,
        subject: shown(letter.subject),
        text: shown(text),
        attachments: letter.attachments.map((attachment) => attachment.name),
      },
      raw: input.raw,
      receivedAt: input.receivedAt,
      forward,
      forwardAfter: new Date(now.getTime() + (updates.length > 0 ? ACCESS_FORWARD_DELAY_MS : 0)),
    },
    updates,
    now,
  );
}

/** Целиком — только письма, связанные с аккаунтом или регистрацией: иначе мы разошлём чужой обман от своего имени. */
function forwardMode(letter: ParsedLetter, today: number, related: boolean): ForwardMode {
  if (!letter.verified) return 'none';
  if (related) return 'full';
  return today < FORWARDED_PER_DAY ? 'notice' : 'none';
}
