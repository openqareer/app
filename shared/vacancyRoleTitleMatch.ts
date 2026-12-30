/**
 * Один и тот же признак «заголовок вакансии похож на роль» — сервер считает
 * им вакансий на роль кампании (`countMatchedVacanciesByRole`), а экран
 * «Вакансии» тем же признаком выбирает записи под выбранный чип роли
 * (B248). Общее место, а не два похожих правила: разошедшиеся версии дали
 * бы разный счёт в баннере «N совпадений» и в списке под тем же фильтром.
 */
/** «dir» — директор только там, где это должность: «Dir.», «Dir of», «Dir, …», «Senior Dir». */
export const DIRECTOR_SHORT =
  /(?<![\p{L}\p{N}])dir(?:\.(?!\p{L})|(?=\s*,)|(?=\s+of\b))|(?<=^|(?:senior|associate|sr\.?)\s+)dir(?![\p{L}\p{N}.])/gu;

function normalize(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s.]/gu, ' ')
      .replace(/\s+/g, ' ')
      // Chief Technical Officer — тот же CTO; вне C-level «technical» и «technology» разные слова.
      .replace(/\b(?:chief technical|technical officer)\b/gu, (phrase) =>
        phrase.replace('technical', 'technology'),
      )
      // B941: Chief Transformation Officer — тот же директор по трансформации.
      .replace(/\bchief transformation officer\b/gu, 'transformation director')
      // B983: «Dir.», «Sr.» и «Assistant Vice President» — те же director, senior и avp.
      .replace(DIRECTOR_SHORT, 'director')
      .replace(/(?<![\p{L}\p{N}])sr(?![\p{L}\p{N}])\.?/gu, 'senior')
      .replace(/\bassistant vice president\b/gu, 'avp')
      .trim()
  );
}

/** Фраза `part` целиком, словами подряд: «cto» не находится внутри «director» (B766). */
function containsPhrase(words: readonly string[], part: readonly string[]): boolean {
  if (part.length === 0 || part.length > words.length) return false;
  for (let start = 0; start + part.length <= words.length; start += 1) {
    if (part.every((word, index) => words[start + index] === word)) return true;
  }
  return false;
}

/**
 * Слова должности и связки: функцию они не называют. «Chief … Officer», «Head of …» и «Директор
 * по …» общие у любых функций, поэтому одни они роль не сводят (B766).
 */
const RANK_WORDS: ReadonlySet<string> = new Set(
  (
    'chief officer director head vp svp evp avp vice president executive deputy associate ' +
    'assistant senior interim acting group global regional of the and for in at to ' +
    'директор директора руководитель начальник заместитель вице президент главный старший ' +
    'исполнительный департамента отдела управления службы направления группы по и в на с'
  ).split(' '),
);

function wordsOf(text: string): string[] {
  return normalize(text).split(' ').filter(Boolean);
}

/** Одно название целиком стоит внутри другого — самое сильное совпадение по словам. */
export function titleContainsRole(title: string, role: string): boolean {
  const titleWords = wordsOf(title);
  const roleWords = wordsOf(role);
  return containsPhrase(titleWords, roleWords) || containsPhrase(roleWords, titleWords);
}

/** «Head of Information Technology» и «Head of IT» — общая функция, хоть слова и разные. */
const SPELLED_OUT: ReadonlyMap<string, readonly string[]> = new Map([
  ['ai', ['artificial', 'intelligence']],
  ['it', ['information', 'technology']],
]);

function withAbbreviations(words: readonly string[]): string[] {
  const added = [...SPELLED_OUT].flatMap(([short, phrase]) =>
    !words.includes(short) && containsPhrase(words, phrase) ? [short] : [],
  );
  return [...words, ...added];
}

/** Слова, по которым роль читается как «head и выше». «Руководитель группы/проекта» — ниже. */
const HEAD_ROLE =
  /(?<![\p{L}\p{N}])(?:head|director|директор[а-я]*|president|президент[а-я]*|vp|svp|evp|avp|chief|c[cedfimtop]o|cpto|chro|начальник|руководитель(?!\s+(?:групп|проект)))(?![\p{L}\p{N}])/u;

/** Явная младшая должность в названии вакансии. */
const JUNIOR_WORDS =
  /(?<![\p{L}\p{N}])(?:менеджер|специалист|маркетолог|аналитик|координатор|ассистент|помощник|стаж[её]р|инженер|разработчик|бухгалтер|экономист|консультант|администратор|байер|manager|specialist|coordinator|analyst|assistant|intern|trainee|engineer|developer|accountant|consultant|administrator|representative|clerk|technician|buyer)(?![\p{L}\p{N}])/u;

/**
 * Руководящая должность рядом с младшей оставляет совпадение: «Директор … / менеджер», General и
 * Country Manager, «Главный инженер». «Ведущий», «старший», lead и senior уровень не поднимают.
 */
const RANKING_WORDS =
  /(?<![\p{L}\p{N}])(?:head|director|директор[а-я]*|president|президент[а-я]*|vp|svp|evp|avp|chief|c[cedfimtop]o|cpto|chro|начальник|руководител[а-я]*|managing|owner|partner|founder|управляющ[а-я]*|general manager|country manager|regional manager|главный (?:бухгалтер|инженер|технолог|экономист|конструктор|энергетик|механик))(?![\p{L}\p{N}])/u;

/** Горячий путь: название и роль сверяются тысячи раз, регулярные выражения — один раз на строку. */
const MAX_CACHED_WORDINGS = 50_000;

function cachedByText(test: (text: string) => boolean): (text: string) => boolean {
  const known = new Map<string, boolean>();
  return (text) => {
    const cached = known.get(text);
    if (cached !== undefined) return cached;
    const result = test(wordsOf(text).join(' '));
    if (known.size >= MAX_CACHED_WORDINGS) known.clear();
    known.set(text, result);
    return result;
  };
}

/** «Ассистент директора», «Business Analyst to COO» — младшие роли при руководителе. */
const isHeadRole = cachedByText((words) => HEAD_ROLE.test(words) && !JUNIOR_WORDS.test(words));
const isJuniorTitle = cachedByText(
  (words) => JUNIOR_WORDS.test(words) && !RANKING_WORDS.test(words),
);

/**
 * B983 (прод 25.12): «Менеджер по закупкам» и «Вице-президент по закупкам» сходились по
 * «по» + «закупкам», и вице-президенту считали вакансии и вилку менеджеров. Отсекается
 * только явная младшая должность: «Procurement» и «AVP, Procurement» уровня не называют.
 */
export function titleMatchesRole(title: string, role: string): boolean {
  const titleWords = wordsOf(title);
  const roleWords = wordsOf(role);
  if (roleWords.length === 0) return false;
  if (containsPhrase(titleWords, roleWords) || containsPhrase(roleWords, titleWords)) return true;
  const known = withAbbreviations(titleWords);
  const shared = withAbbreviations(roleWords).filter((word) => known.includes(word));
  if (shared.length < 2 || shared.every((word) => RANK_WORDS.has(word))) return false;
  return !(isHeadRole(role) && isJuniorTitle(title));
}
