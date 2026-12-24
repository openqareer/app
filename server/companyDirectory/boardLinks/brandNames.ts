/**
 * B910: what a company name says about a board that several companies share, or whose address is a
 * readable word. Kept apart from the verdict: every rule here was read off real boards on 24.12.
 */
const ARTICLE = /^(?:the|a|an|le|la|der|die|das)$/;
/** First words that say nothing alone: «American Heartland Insurance» is no kin of «American Staffing». */
const COMMON =
  /^(?:advanced|all|alpine|american|animal|atlantic|best|blue|camp|center|central|city|clinic|coastal|college|community|dental|east|eastern|elite|family|first|general|global|golden|grand|great|green|group|happy|health|home|hotel|international|kids|little|lake|mountain|national|new|north|northern|old|pacific|pet|premier|prime|pro|public|quality|red|regional|restaurant|river|royal|saint|sankt|school|senior|silver|smart|south|southern|state|stadt|summit|sunny|super|total|twin|united|universal|us|usa|valley|village|west|western|white|xn)$/;
const BRAND_MIN = 3;

const fold = (value: string): string =>
  value
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .replaceAll('ß', 'ss')
    .toLowerCase();

const wordsOf = (value: string): readonly string[] =>
  (
    fold(value)
      .replace(/['’`]/g, '')
      .match(/[\p{L}\p{N}]+/gu) ?? []
  ).filter((word, at) => at > 0 || !ARTICLE.test(word));

/** The leading word of a name or a company key; two of them when the first is short or common. */
export function brandOf(name: string): string {
  const [first = '', second = ''] = wordsOf(name);
  return first.length < BRAND_MIN || /^\d+$/.test(first) || COMMON.test(first)
    ? `${first} ${second}`.trim()
    : first;
}

/** A point and its network: two leading words agree, or one that the board address repeats. */
export function sharesBrand(companyName: string, holderName: string, slug: string): boolean {
  const brand = brandOf(companyName);
  if (brand === '' || brand !== brandOf(holderName)) return false;
  const two = (name: string): string => wordsOf(name).slice(0, 2).join(' ');
  return two(companyName) === two(holderName) || compactSlug(slug).includes(brand.replace(' ', ''));
}

/** Platforms that name a board by a number or a code; the address says nothing about the owner. */
const CODED = new Set([
  ...['adp', 'coveto', 'helixjobs', 'paycom', 'paycor', 'paylocity', 'tenstreet', 'ukg'],
  'ukgready',
]);
const SERVICE_WORDS =
  /careers?|jobs?|karriere|stellenangebote|recruitment|recruiting|candidateportal|portal|vagas|bewerbung|external|www|emploi|recrutement|hiring|apply|talent/g;
const DOMAIN_TAIL = /\.(?:zohorecruit|dvinci|com|de|fr|eu|net|org|io)(?=[./-]|$).*$/;
/** Up to four letters an address is usually an abbreviation («lri», «jfmd»), which proves nothing either way. */
const READABLE = /[a-z]{5,}/;
const PIECE = 4;

const compactSlug = (slug: string): string => fold(slug).replace(/[^\p{L}\p{N}]+/gu, '');

/**
 * True for an address that reads as another name: «feelalive» of Cena5, «recrutia» of Ecovis. Any
 * shared piece of four letters, a three-letter word or the initials is enough to stay silent; so is a
 * name in another script, which cannot be compared with a Latin address.
 */
export function addressNamesAnother(provider: string, slug: string, companyName: string): boolean {
  if (CODED.has(provider) || /[^\p{Script=Latin}\P{L}]/u.test(companyName.normalize('NFKC')))
    return false;
  const host = fold(slug).replace(DOMAIN_TAIL, '');
  const bare = compactSlug(host.replace(SERVICE_WORDS, ''));
  if (!READABLE.test(bare)) return false;
  const words = fold(companyName).match(/[\p{L}\p{N}]+/gu) ?? [];
  const address = compactSlug(host);
  const initials = words.map((word) => word[0]).join('');
  return !(
    words.some((word) => word.length > 2 && address.includes(word.slice(0, PIECE))) ||
    (initials.length > 2 && bare.includes(initials.slice(0, 3))) ||
    words.join('').includes(bare.slice(0, PIECE))
  );
}
