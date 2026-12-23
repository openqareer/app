import { nameTokens, sameName } from './profilePackageNames';

/**
 * К чему относятся слова кандидата: к делу, к месту работы или только к знаниям. Модель охотно
 * приписывает сказанное ближайшему месту, поэтому принадлежность проверяется здесь.
 */

/** «Мои знания: …», «Знаю 1С», «I know SAP»: умение, а не сделанное на каком-то месте. */
const KNOWLEDGE =
  /^[\s«"•*–—-]*(?:(?:мои|мой|my)\s+)?(?:знания|знаю|разбираюсь|владею\s+(?:навык|техник|метод|язык|инструмент|программ)\p{L}*|знаком[а]?\s+с|подходы|стиль|knowledge|approach(?:es)?|style|i\s+know|i\s+understand|(?:i\s+am|i'm)\s+familiar|familiar\s+with)(?=$|[^\p{L}])/iu;
/** «Знаю 1С, веду в ней учёт», «Разбираюсь с жалобами: их стало на 30 % меньше» — уже дело. */
const DOING_NOW =
  /(?:^|[^\p{L}])(?:веду|делаю|работаю|использую|применяю|настраиваю|обучаю|управляю|use|run|manage|teach|led|built|ran|won|cut|grew|drove|made)(?=$|[^\p{L}])/iu;
const RESULT_NUMBER = /\d\s*%|процент|percent|(?:^|[^\p{L}])(?:вдвое|втрое|twice)(?=$|[^\p{L}])/iu;
const DONE_RU =
  /(?<!\p{L})\p{L}*(?:[аияеуы]л|[аияеуы]л[аи]|[аияеуы]лся|[аияеуы]л[аи]сь|в[её]л|в[её]л[аи])(?!\p{L})/giu;
/** Существительные, похожие на глагол прошедшего времени. */
const NOT_DONE_RU =
  /^(?:материал|персонал|канал|капитал|журнал|портал|интервал|потенциал|функционал|терминал|арсенал|филиал|сериал|идеал|оригинал|регул|стил|дел|отдел|раздел|предел|правил|сил|тыл|тел|цел|мал|бел|скал|шкал|зал|бал|вал|шефповел|сигнал|квартал|модул|стул|накопител)[аи]?$/iu;
const DONE_EN = /(?<!\p{L})\p{L}{2,}ed(?!\p{L})/giu;
const NOT_DONE_EN =
  /^(?:experienced|skilled|versed|based|advanced|related|distributed|certified|need|speed|embedded|shared|detailed|focused|seasoned|motivated|dedicated|integrated|applied|automated|managed|structured|unlimited|limited|united|led|used|interested|qualified|specialized|connected)$/iu;

/** Говорит ли фраза о сделанном: глагол прошедшего времени, дело сейчас или результат числом. */
export const tellsDoing = (text: string): boolean =>
  DOING_NOW.test(text) ||
  RESULT_NUMBER.test(text) ||
  (text.match(DONE_RU) ?? []).some((word) => !NOT_DONE_RU.test(word)) ||
  (text.match(DONE_EN) ?? []).some((word) => !NOT_DONE_EN.test(word));

export const isKnowledge = (sentence: string): boolean =>
  KNOWLEDGE.test(sentence) && !tellsDoing(sentence);

const BULLET = /^\s*[•*–—-]/u;

/** Фразы рассказа о знаниях; список под заголовком «Мои знания:» относится туда же. */
export function knowledgeOf(story: readonly string[]): ReadonlySet<string> {
  const found = new Set<string>();
  let listed = false;
  for (const said of story) {
    const known: boolean = isKnowledge(said) || (listed && BULLET.test(said) && !tellsDoing(said));
    listed = (listed && BULLET.test(said)) || (known && /:\s*$/u.test(said));
    if (known) found.add(said);
  }
  return found;
}

/** Названия, которые кандидат привёл только как знания, а о деле с ними не говорил. */
export function knownOnlyNames(
  text: string,
  story: readonly string[],
  profile: readonly string[],
): string[] {
  const knowledge = knowledgeOf(story);
  const known = [...knowledge].flatMap(nameTokens);
  if (known.length === 0) return [];
  const done = [...story.filter((said) => !knowledge.has(said)), ...profile].flatMap(nameTokens);
  const has = (names: readonly string[], name: string) =>
    names.some((other) => sameName(other, name));
  return [...new Set(nameTokens(text))].filter((name) => has(known, name) && !has(done, name));
}

const LEGAL_FORM = /^(?:ооо|оао|зао|пао|ао|ип|нко|гк|llc|ltd|inc|corp|gmbh|co|the|группа|group)$/iu;
/** Слова, которые есть в сотнях названий: «Банк Москвы» по одной «Москве» не узнать. */
const GENERIC_NAME =
  /^(?:банк|центр|склад|магазин|школ|клиник|больниц|поликлиник|аптек|завод|фабрик|отел|гостиниц|кафе|ресторан|студи|салон|институт|университет|академи|медицинск|городск|областн|торгов|компани|фирм|агентств|здоровь|цифр|москв|московск|петербург|росси|российск|bank|center|centre|clinic|hospital|school|shop|store|hotel|restaurant|studio|university|institute|academy|agency|company|digital|global|cloud|lab|labs|health|medical|city|moscow|london|russia|international)/iu;

/**
 * Назван ли работодатель или проект в старой записи: целиком («Склад Север») или одним собственным
 * словом с заглавной («в Россетях»). Первое слово фразы заглавное всегда и само по себе не считается.
 */
export function namesOwner(note: string, owner: string): boolean {
  const words = (text: string) => text.match(/[\p{L}\d][\p{L}\d&+#.-]*/gu) ?? [];
  const flat = (text: string) => ` ${words(text.toLocaleLowerCase('ru')).join(' ')} `;
  if (owner.trim() && flat(note).includes(flat(owner))) return true;
  const own = words(owner).filter(
    (word) => !LEGAL_FORM.test(word) && !GENERIC_NAME.test(word) && word.length > 1,
  );
  const said = [...note.matchAll(/(?<=[\p{L}\d,;:»)"]\s+[«"(]?)\p{Lu}[\p{L}\d&+#.-]*/gu)];
  return said.some(([word]) => own.some((name) => sameName(name, word)));
}

const ASKS =
  /(?<!(?:^|[^\p{L}])(?:не|not|I|to)\s+)(?<![\p{L}])(?:предложи|напиши|перепиши|составь|сформулируй|придумай|подготовь|сделай|обнови|нужен|нужно|хочу|write|rewrite|draft|suggest|propose|compose|prepare|need)(?:те)?(?![\p{L}])([^.!?]{0,80})/giu;
/** Именно раздел: в кавычках, с заглавной или со словом «раздел»; «расскажу о себе» — не он. */
const ABOUT_SECTION =
  /[«"“](?:[Оо] себе|[Оо]бо мне)[»"”]|(?<![\p{L}])(?:О себе|Обо мне)(?![\p{L}])|раздел\p{L}*\s+(?:о\s+себе|обо\s+мне)|(?<![\p{L}])About(?![\p{L}])|about\s+(?:me|section)|(?:professional|profile|resume|cv)\s+summary|summary\s+section/u;
/** «Напиши, пожалуйста, о себе три предложения»: раздел назван сразу за просьбой. */
const ABOUT_NEXT =
  /^[\s,]*(?:(?:пожалуйста|мне|текст|блок|новый|новое|короткий|коротко)[\s,]+)*(?:о\s+себе|обо\s+мне)(?![\p{L}])/iu;
const ADDS = /дополн|добав|(?<!\p{L})add(?!\p{L})/iu;

export const asksForAbout = (said: string): boolean =>
  [...said.matchAll(ASKS)].some(([, rest]) => {
    const section = ABOUT_SECTION.exec(rest!) ?? ABOUT_NEXT.exec(rest!);
    return section !== null && !ADDS.test(rest!.slice(0, section.index));
  });

const COUNT_WORDS: Readonly<Record<string, number>> = {
  ...{ два: 2, две: 2, двух: 2, три: 3, трёх: 3, трех: 3, четыре: 4, четырёх: 4, четырех: 4 },
  ...{ пять: 5, пяти: 5, шесть: 6, шести: 6, семь: 7, семи: 7, восемь: 8, восьми: 8 },
  ...{ десять: 10, десяти: 10, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7 },
  ...{ eight: 8, ten: 10 },
};
const SENTENCES_BY_DEFAULT = 5;

/** Сколько предложений просит кандидат в новом «О себе»; `undefined` — о разделе он не просил. */
export function requestedAboutSentences(story: readonly string[]): number | undefined {
  const asked = story.find(asksForAbout);
  if (asked === undefined) return undefined;
  const count = /([\p{L}\d]+)\s+(?:предложени|sentence)/iu.exec(asked)?.[1]?.toLowerCase() ?? '';
  return COUNT_WORDS[count] ?? (/^\d{1,2}$/u.test(count) ? Number(count) : SENTENCES_BY_DEFAULT);
}

/** «в т. ч. на 10 %» предложение не делит: новое начинается с заглавной. */
export const sentencesOf = (text: string): string[] =>
  text.split(/(?<=[.!?…])\s+(?=[«"“]?\p{Lu})|\n+/u);

export const sentenceCount = (text: string): number =>
  sentencesOf(text).filter((part) => /\p{L}/u.test(part)).length;

const LIST_ITEM_WORDS = 3;

/** Самое длинное перечисление названий подряд; обычные слова («выкладка, заказ») не в счёт: «TypeScript, React, Node.js, Docker…». */
export function longestList(text: string): number {
  const runs = text.split(/[.!?…:;]\s+|\n+/u).map((part) => {
    const items = part.split(/\s*,\s*|\s+(?:и|and|&)\s+/u);
    let [run, longest] = [0, 0];
    for (const item of items) {
      const name = /[\p{Lu}\d]/u.test(item) && item.trim().split(/\s+/u).length <= LIST_ITEM_WORDS;
      run = name ? run + 1 : 0;
      longest = Math.max(longest, run);
    }
    return longest;
  });
  return Math.max(0, ...runs);
}
