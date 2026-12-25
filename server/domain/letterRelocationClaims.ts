/**
 * B946, решение владельца 25.12: готовность к переезду и к удалённой работе тоже говорит, где кандидат живёт
 * и откуда работает. Шаблон сверяется с целой частью фразы; «готов возглавить удалённую команду» — опыт.
 * Письмо пишется на языке вакансии, поэтому правило есть на всех языках кабинета.
 */
const CAPITALISED = String.raw`\p{Lu}[\p{L}'’-]*(?:\s+\p{Lu}[\p{L}'’-]*)*`;

const RU_LEAD = String.raw`(?:(?:и|но|а|я|мне|меня|сейчас|также|при\s+необходимости|полностью|всегда)\s+)*`;
const RU_OPEN = String.raw`(?:готова?|открыта?|доступен|доступна|согласен|согласна|не\s+против|предпочитаю|предпочту|рассматриваю|рассмотрю|(?:могу|готова?)\s+рассмотреть|интересует|подходит|возмож(?:ен|на)|ищу)`;
const RU_ADJECTIVE = String.raw`(?:(?:глобальн|международн|полн|полностью|возможн|быстр|руководящ|executive)\p{L}*\s+)*`;
const RU_FORMAT = String.raw`(?:удал[её]нн|дистанционн|гибридн|офисн)\p{L}*`;
const RU_TERM = String.raw`${RU_ADJECTIVE}(?:(?:переезд|релокаци|удал[её]нк)\p{L}*|relocation|remote|${RU_FORMAT}(?:\s+(?:и|или)\s+${RU_FORMAT})*\s+(?:работ|формат|режим|занятост|рол|позици)\p{L}*(?:\s+работы)?)`;
const RU_TERMS = String.raw`${RU_TERM}(?:(?:,|\s+и|\s+или)\s+(?:к\s+)?${RU_TERM})*`;
const RU_TAIL = String.raw`(?:\s+(?:по\s+всему\s+миру|глобально|(?:в|на|из)\s+(?:люб|друг)\p{L}+\s+(?:стран|город|точк|регион)\p{L}*(?:\s+мира)?|при\s+необходимости|с\s+семь[её]й|для\s+(?:этой\s+)?(?:руководящ\p{L}+\s+)?(?:роли|позиции|должности)|на\s+руководящ\p{L}+\s+(?:роль|позицию|должность)|(?:в|во|на|из)\s+${CAPITALISED}))*`;
const RU_MOVE = String.raw`(?:переехать|переезжать|релоцироваться|перебраться)`;

const EN_SUBJECT = String.raw`(?:(?:and|but)\s+)?(?:(?:[Ii]\s+am|[Ii]['’]m|am|[Ii]\s+would\s+be|[Ii]['’]d\s+be|would\s+be)\s+)?`;
const EN_ADVERB = String.raw`(?:(?:currently|now|also|fully|always|equally|immediately)\s+)*`;
const EN_OPEN = String.raw`(?:open|available|ready|willing|happy|prepared|able|flexible|keen|free)\s+(?:to|for|with)\s+(?:(?:consider|discuss|explor)(?:e|ing)?\s+)?`;
const EN_ADJECTIVE = String.raw`(?:(?:an?|any|the|both|your|my|global|worldwide|executive|international|full|full-time|fully|immediate|possible|potential|senior|leadership)\s+){0,4}`;
const EN_KIND = String.raw`(?:relocation|relocate|relocating|remote|remotely|hybrid|on-?site|in[ -]office|office-based|work(?:ing)?\s+remotely)`;
const EN_NOUN = String.raw`(?:\s+(?:work|working|roles?|positions?|formats?|basis|set-?ups?|jobs?|opportunit(?:y|ies)|arrangements?|assignments?|engagements?|employment|packages?))?`;
const EN_TERM = `${EN_ADJECTIVE}${EN_KIND}${EN_NOUN}`;
const EN_TERMS = String.raw`${EN_TERM}(?:(?:\s*[,/&]\s*|,?\s+(?:and|or)\s+)(?:to\s+|for\s+)?${EN_TERM})*`;
const EN_TAIL = String.raw`(?:\s+(?:globally|worldwide|internationally|anywhere(?:\s+in\s+the\s+world)?|immediately|(?:if|when|as)\s+(?:needed|required|necessary)|with\s+my\s+family|(?:to|in|within|across|from)\s+(?:the\s+)?${CAPITALISED}(?:\s+or\s+(?:the\s+)?${CAPITALISED})*|for\s+(?:the\s+right|this|an?|your)\s+(?:(?:executive|senior|leadership)\s+)?(?:role|opportunity|position|company)))*`;

const PLACE = String.raw`(?:(?:los|les)\s+)?(?:(?:Émirats|Emiratos|Emirados)\s+\p{L}+\s+\p{L}+|${CAPITALISED})`;
const SINCE = String.raw`(?:\s+(?:(?:seit|depuis|desde)\s+\d{4}|actualmente|atualmente|actuellement|derzeit))?`;
const FAR = String.raw`(?:\s+(?:weltweit|international\p{L}*|internacional\p{L}*|mondial\p{L}*|global\p{L}*|(?:dans\s+le\s+monde\s+entier|en\s+todo\s+el\s+mundo|em\s+todo\s+o\s+mundo)))?`;
const DE_TERM = String.raw`(?:(?:einen?|den|globale|weltweite|internationale|vollständige)\s+)*(?:umzug|relocation|remote(?:-?arbeit)?|home-?office|hybrid\p{L}*(?:\s+arbeit\p{L}*)?|remote\s+zu\s+arbeiten|umzuziehen)`;
const FR_TERM = String.raw`(?:(?:une?|le|la|l['’])\s*)?(?:relocalisation|relocation|déménagement|déménager|mobilité(?:\s+(?:internationale|géographique))?|télétravail|travail(?:ler)?\s+(?:à\s+distance|hybride|en\s+remote)|remote)`;
const ES_TERM = String.raw`(?:(?:el|la|una?|l)\s+)?(?:reubicación|reubicarme|relocalización|relocation|mudarme|trasladarme|traslado|trabajo\s+(?:remoto|híbrido|a\s+distancia|presencial)|trabajar\s+(?:en\s+remoto|de\s+forma\s+remota|a\s+distancia)|remoto)`;
const PT_TERM = String.raw`(?:(?:[oa]|uma?)\s+)?(?:mudança|mudar-me|me\s+mudar|realocação|relocação|relocation|trabalho\s+(?:remoto|híbrido|presencial)|trabalhar\s+(?:remotamente|de\s+forma\s+remota)|remoto)`;

const compile = (sources: readonly string[]) =>
  sources.map((source) => new RegExp(`^${source}$`, 'u'));

const CLAIMS = compile([
  String.raw`${RU_LEAD}${RU_OPEN}\s+(?:(?:также|только)\s+)?(?:(?:к|на|для|возможность)\s+)?${RU_TERMS}${RU_TAIL}`,
  String.raw`${RU_LEAD}${RU_OPEN}\s+(?:к\s+)?предложени\p{L}+\s+(?:с|на)\s+(?:возможностью\s+)?${RU_TERM}`,
  String.raw`${RU_LEAD}(?:готова?|могу|хочу|планирую|не\s+против|согласен|согласна|рассматриваю\s+возможность)\s+(?:(?:быстро|также)\s+)?${RU_MOVE}${RU_TAIL}`,
  String.raw`(?:переезд|релокация|удал[её]нка|удал[её]нн(?:ая|ый)\s+(?:работа|формат))\s+(?:мне\s+|для\s+меня\s+)?(?:возмож(?:ен|на)|не\s+проблема|подходит|интересу?ет|рассматриваю)`,
  String.raw`${EN_SUBJECT}${EN_ADVERB}${EN_OPEN}${EN_TERMS}${EN_TAIL}`,
  String.raw`(?:and\s+)?(?:[Ii]\s+)?(?:can|could|would|will|may)\s+(?:(?:also|gladly|happily)\s+)?(?:consider\s+)?(?:relocate|relocating|relocation)${EN_TAIL}`,
  String.raw`${EN_SUBJECT}${EN_ADVERB}(?:remote|working\s+remotely)\s+since\s+\d{4}`,
  String.raw`(?:relocation|remote\s+work)\s+(?:is\s+)?(?:possible|welcome|fine|not\s+a\s+problem|no\s+problem)`,
]);

/** Где живёт или откуда работает: место названо с заглавной, «vivo en primera persona» остаётся. */
const OTHER_PLACES = compile([
  String.raw`(?:ich\s+)?(?:wohne|lebe)\s+(?:(?:derzeit|aktuell|zurzeit)\s+)?in\s+${PLACE}${SINCE}`,
  String.raw`ich\s+bin\s+(?:(?:derzeit|aktuell)\s+)?in\s+${PLACE}\s+(?:ansässig|wohnhaft)`,
  String.raw`(?:mein\s+)?(?:[Ww]ohnsitz|[Ww]ohnort|[Ss]tandort)(?:\s+ist|\s*:)\s+(?:in\s+)?${PLACE}`,
  String.raw`(?:ich\s+)?arbeite\s+(?:remote|hybrid|von\s+zu\s+[Hh]ause|im\s+[Hh]ome-?[Oo]ffice)(?:\s+aus\s+${PLACE})?${SINCE}`,
  String.raw`(?:[Jj]['’]habite|je\s+vis|je\s+réside)\s+(?:actuellement\s+)?(?:à|au|aux|en)\s+${PLACE}${SINCE}`,
  String.raw`je\s+suis\s+(?:actuellement\s+)?(?:basée?|installée?|domiciliée?)\s+(?:à|au|aux|en)\s+${PLACE}${SINCE}`,
  String.raw`je\s+travaille\s+(?:à\s+distance|en\s+télétravail|en\s+remote|en\s+hybride)(?:\s+depuis\s+${PLACE})?${SINCE}`,
  String.raw`(?:actualmente\s+)?(?:vivo|resido)\s+(?:actualmente\s+)?en\s+${PLACE}${SINCE}`,
  String.raw`(?:actualmente\s+)?estoy\s+(?:actualmente\s+)?(?:basad|ubicad|radicad)[oa]\s+en\s+${PLACE}${SINCE}`,
  String.raw`trabajo\s+(?:en\s+remoto|de\s+forma\s+remota|a\s+distancia|desde\s+casa)(?:\s+desde\s+${PLACE})?${SINCE}`,
  String.raw`(?:atualmente\s+)?(?:moro|resido|vivo)\s+(?:atualmente\s+)?(?:em|no|na)\s+${PLACE}${SINCE}`,
  String.raw`(?:atualmente\s+)?estou\s+(?:atualmente\s+)?(?:basead|sediad|localizad)[oa]\s+(?:em|no|na)\s+${PLACE}${SINCE}`,
  String.raw`trabalho\s+(?:remotamente|de\s+forma\s+remota|de\s+casa)(?:\s+(?:de|a\s+partir\s+de)\s+${PLACE})?${SINCE}`,
]);

/** Сверяются с фразой строчными буквами. */
const OTHER_READINESS = compile([
  String.raw`(?:ich\s+bin\s+)?(?:auch\s+)?(?:umzugsbereit|(?:offen|bereit|verfügbar)\s+(?:(?:für|zu[mr]?)\s+)?${DE_TERM}(?:\s+(?:und|oder)\s+${DE_TERM})*${FAR})`,
  String.raw`(?:ein\s+)?umzug\s+ist\s+(?:für\s+mich\s+)?(?:möglich|kein\s+problem|vorstellbar)`,
  String.raw`(?:je\s+suis\s+)?(?:également\s+)?(?:ouverte?|disponible|prête?)\s+(?:à|au|aux|pour|en)\s*${FR_TERM}(?:\s+(?:et|ou)\s+(?:(?:à|au|pour)\s*)?${FR_TERM})*${FAR}`,
  String.raw`(?:estoy\s+)?(?:también\s+)?(?:abiert[oa]|dispuest[oa]|disponible|list[oa])\s+(?:al?|para)\s+${ES_TERM}(?:\s+(?:y|o|u)\s+(?:al?\s+|para\s+)?${ES_TERM})*${FAR}`,
  String.raw`(?:tengo\s+)?disponibilidad\s+para\s+${ES_TERM}${FAR}`,
  String.raw`(?:estou\s+)?(?:também\s+)?(?:abert[oa]|dispost[oa]|disponível|pront[oa])\s+(?:[aà]|ao|para)\s+${PT_TERM}(?:\s+(?:e|ou)\s+(?:(?:[aà]|ao|para)\s+)?${PT_TERM})*${FAR}`,
  String.raw`(?:tenho\s+)?disponibilidade\s+para\s+${PT_TERM}${FAR}`,
]);

const TAILS = compile([
  String.raw`(?:к\s+)?${RU_TERMS}${RU_TAIL}`,
  String.raw`(?:to\s+|for\s+)?${EN_TERMS}${EN_TAIL}`,
  String.raw`(?:für\s+|zu[mr]?\s+)?${DE_TERM}`,
  String.raw`(?:(?:à|au|pour)\s*)?${FR_TERM}`,
  String.raw`(?:(?:al?|para)\s+)?${ES_TERM}`,
  String.raw`(?:(?:[aà]|ao|para)\s+)?${PT_TERM}`,
]);
const OPENNESS =
  /(?:^|\s)(?:готова?|открыта?|рассматриваю|open|available|ready|willing|offen|bereit|ouverte?|prête?|disponible|abiert[oa]|dispuest[oa]|abert[oa]|dispost[oa]|disponível)(?=\s)/u;

/** «Готов к переезду», «available for global remote work»: `text` — часть фразы без хвостовых знаков. */
export function isRelocationClaim(text: string): boolean {
  // «Available for Global Remote & Executive Relocation» — заголовок профиля с заглавных.
  const lower = text.toLowerCase();
  return (
    CLAIMS.some((claim) => claim.test(text) || claim.test(lower)) ||
    OTHER_PLACES.some((claim) => claim.test(text)) ||
    OTHER_READINESS.some((claim) => claim.test(lower))
  );
}

/** «Открыт к новым ролям и переезду»: хвост держится на «открыт» из прежней части фразы. */
export function isRelocationTail(text: string, before: string): boolean {
  return OPENNESS.test(before.toLowerCase()) && TAILS.some((tail) => tail.test(text.toLowerCase()));
}

const FORMAT_LABEL =
  /^(?:(?:предпочтительный|желаемый)\s+)?формат(?:\s+работы)?\s*[:—–-]\s*.{0,60}(?:удал|дистанц|гибрид|офис)|^(?:preferred\s+)?(?:work(?:ing)?\s+)?(?:format|mode|arrangement|availability)\s*[:—–-]\s*.{0,60}(?:remote|hybrid|on-?site|office|relocat)/iu;

/** «Формат работы: удалённо или гибридно» — строка целиком. */
export const isFormatLabel = (text: string): boolean => FORMAT_LABEL.test(text);

const OPEN_INSIDE = new RegExp(
  String.raw`^((?:[Ii]\s+am|[Ii]['’]m|[Aa]s)\s+an?\s+[^.;]{1,80}?),?\s+(?:(?:currently|also|who\s+is)\s+)*${EN_OPEN}${EN_TERMS}(?=\s+with\s|[.,;!?]|$)`,
  'u',
);
const RU_SEARCH_FORMAT =
  /^((?:сейчас\s+|я\s+|сейчас\s+я\s+)?(?:ищу|рассматриваю)\s[^.;]{1,120}?)\s+(?:в\s+(?:удал[её]нном|гибридном|дистанционном)\s+(?:формате|режиме)|на\s+удал[её]нке|с\s+возможностью\s+(?:удал[её]нной\s+работы|переезда|релокации))(?=\s*(?:[.,;!?]|$)|\s+в\s+\p{Lu}{2})/iu;
const EN_SEARCH_FORMAT =
  /\b((?:looking\s+for|seeking|interested\s+in)\s+)(an?\s+)?(?:(?:fully|global)\s+)*(?:remote|hybrid)(?:\s*(?:\/|or|and)\s*(?:remote|hybrid|on-?site))*\s+(?![^.;]*(?:monitoring|control|sensing|access|vehicle|powertrain))(?=(?:[\p{L}/&-]+\s+){1,5}(?:roles?|positions?|jobs?|opportunit))/iu;

/** Слова о формате внутри нужной фразы: «ищу роль COO в удалённом формате» → «ищу роль COO». */
export function withoutInnerFormat(sentence: string): string {
  return sentence
    .replace(/(?<=(?<!\p{L})bereit),\s+(?=(?:umzuziehen|remote\s+zu\s+arbeiten))/u, ' ')
    .replace(OPEN_INSIDE, '$1')
    .replace(RU_SEARCH_FORMAT, '$1')
    .replace(EN_SEARCH_FORMAT, (_, verb: string, article: string | undefined, offset: number) => {
      const next = sentence.slice(offset + _.length);
      if (!article) return verb;
      return `${verb}${/^(?:[aeio]|[FHLMNRSX][A-Z])/u.test(next) ? 'an' : 'a'} `;
    });
}

const COMPLEMENT =
  /^(?:offen|bereit|verfügbar|disponible|prête?|ouverte?|abiert[oa]|dispuest[oa]|list[oa]|disponível|abert[oa]|pront[oa]|dispost[oa])(?!\p{L})/u;
const LOST_SUBJECT = /^\s*(ich\s+bin|je\s+suis|estoy|estou|ich|je|j['’])(?!\p{L})/iu;
const COPULA: Readonly<Record<string, string>> = { ich: 'Ich bin', je: 'Je suis' };

/** Остаток немецкой, французской, испанской или португальской фразы без убранного начала. */
export function withForeignSubject(rest: string, sentence: string): string | null {
  const lead = LOST_SUBJECT.exec(sentence)?.[1]?.toLowerCase();
  if (!lead) return null;
  const first = lead.startsWith('ich') ? 'ich' : /^j/u.test(lead) ? 'je' : '';
  if (COMPLEMENT.test(rest)) return `${COPULA[first] ?? lead.replace(/^e/u, 'E')} ${rest}`;
  if (!first || LOST_SUBJECT.test(rest)) return null;
  if (first === 'je') return /^[aeiouhéè]/u.test(rest) ? `J’${rest}` : `Je ${rest}`;
  return `Ich ${rest}`;
}

const OPENNESS_LEAD =
  /^\s*((?:(?:и|я|также)\s+)*(?:готова?|открыта?)|(?:I\s+am|I['’]m|I\s+would\s+be)\s+(?:(?:also|fully)\s+)?(?:open|ready|available|willing|happy)|(?:ich\s+bin\s+)?(?:auch\s+)?(?:offen|bereit)|(?:je\s+suis\s+)?(?:ouverte?|prête?|disponible)|(?:estoy\s+)?(?:abiert[oa]|dispuest[oa]|disponible)|(?:estou\s+)?(?:abert[oa]|dispost[oa]|disponível))\s+(к|to|for|für|zu[mr]?|à|au|aux|pour|al?|ao|para)\s/iu;
/** Дательный падеж: «новым проектам», «работе вахтой», а не «руковожу», «уже». */
const RU_OBJECT =
  /^(?!(?:уже|также|ещ[её]|более|все|где|не)\s)\p{L}*(?:ым|им|ому|ему|ам|ям|ой|ию|\p{L}{3}е)(?!\p{L})/u;
const PREPOSITION = /^(?:к|to|for|für|zu[mr]?|à|au|aux|pour|al?|ao|para)\s/iu;

/** «Открыт к удалённой работе и новым проектам» → «Открыт к новым проектам»: хвосту нужно его начало. */
export function withOpenness(text: string, removed: string): string {
  const [, lead = '', preposition = ''] = OPENNESS_LEAD.exec(removed) ?? [];
  if (!lead) return text;
  if (PREPOSITION.test(text)) return `${lead} ${text}`;
  const object =
    (preposition === 'к' && RU_OBJECT.test(text)) ||
    // «Ready to relocate and lead a team»: второй глагол держится на том же «ready to».
    (/\sto\s+(?:relocate|work)(?!\p{L})/u.test(removed) && /^\p{Ll}+(?<!ing)\s/u.test(text)) ||
    (/^(?:to|for)$/u.test(preposition) &&
      /^(?:new|other|business|frequent|travel|short|contract|part-time|full-time|start)(?!\p{L})/u.test(
        text,
      )) ||
    (/^(?:für|zu[mr]?)$/u.test(preposition) && /^(?:neue\p{L}*\s+)?\p{Lu}/u.test(text));
  return object ? `${lead} ${preposition} ${text}` : text;
}
