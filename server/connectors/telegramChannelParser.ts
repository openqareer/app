import { GO_LANGUAGE } from '../../shared/goLanguage';
import { classifyTelegramPost } from './telegramPostType';
import type { UnifiedVacancy, VacancySalary } from '../domain/unifiedVacancy';
import type { VacancySalaryPeriod } from '../../shared/vacancySalaryPeriod';
import { calculateVacancyFingerprint } from '../vacancies/vacancyFingerprint';
import { decodeFeedEntities } from './feedText';
import { extractTelegramJobHeader } from './telegramJobHeader';
import { extractManagementSkillsFromText } from './managementSkillsDictionary';

const KNOWN_TECH_KEYWORDS = [
  'React',
  'TypeScript',
  'JavaScript',
  'Node.js',
  'Python',
  'Go',
  'Golang',
  'Java',
  'Kotlin',
  'Swift',
  'C++',
  'Rust',
  'PostgreSQL',
  'MySQL',
  'MongoDB',
  'Redis',
  'Kafka',
  'RabbitMQ',
  'Docker',
  'Kubernetes',
  'AWS',
  'GCP',
  'Azure',
  'GraphQL',
  'REST',
  'FastAPI',
  'Django',
  'Spring',
  'Next.js',
  'Vue',
  'Angular',
  'QA',
  'DevOps',
  'ML',
  'AI',
  'Product Manager',
  'Project Manager',
  'Team Lead',
  'Tech Lead',
  'Engineering Manager',
  'Head of Engineering',
  'CTO',
];

const GAP = String.raw`[ \t\u00a0]*`;
const END = String.raw`(?![\p{L}])`;
const SLASH_UNIT = String.raw`\/${GAP}(hour|hr|month|mo|year|yr|day|week|wk|час|мес(?:яц)?|год|день|нед[а-я]*|смен[а-я]*)${END}`;
const EN_UNIT = String.raw`(?:per|an?|each|every)[ \t]+(hour|hr|month|mo|year|yr|annum|day|week|wk|shift|diem)${END}`;
const RU_UNIT = String.raw`(?:в|за)[ \t]+(час|месяц|мес|год|день|неделю|смену|сутки)${END}`;
/** Без предлога и косой черты — только целые слова периода; «annual bonus» — не период. */
const BARE_UNIT = String.raw`(hourly|monthly|annually|yearly|daily|weekly)${END}(?![ \t]+(?:bonus|бонус))`;
/** «/hour», «per hour», «a month», «в год» сразу после суммы, в той же строке. */
const PERIOD_AFTER = new RegExp(
  String.raw`^${GAP}(?:USD|EUR|GBP|руб|₽)?\.?${GAP}(?:${SLASH_UNIT}|${EN_UNIT}|${RU_UNIT}|${BARE_UNIT})`,
  'iu',
);
/** «Hourly rate: $15» — слово о периоде перед суммой, в той же строке. */
const PERIOD_BEFORE =
  /(?:\b(?:hourly|monthly|yearly|daily|weekly)(?:[ \t]+(?:rate|pay|salary|wage|compensation))?|\bannual[ \t]+(?:salary|pay|compensation))[ \t:-]*$/iu;

function periodOfWord(word: string): VacancySalaryPeriod | 'unknown' {
  const w = word.toLowerCase();
  if (/^(?:hour|hr|час)/u.test(w)) return 'hour';
  if (/^(?:month|mo$|мес)/u.test(w)) return 'month';
  if (/^(?:year|yr|annu|год)/u.test(w)) return 'year';
  return 'unknown';
}

/**
 * B866: период называется словами рядом с суммой («$15/hour», «в год») в той же строке.
 * «В день», «в неделю», «за смену» — период неизвестен, а не месяц. Источник период не называл:
 * пары доказательства (`periodEvidence`) нет, поэтому рыночные оценки и `baseSalary` период
 * не принимают.
 */
function periodNear(
  text: string,
  start: number,
  end: number,
): Pick<VacancySalary, 'period' | 'periodFromText'> {
  const found = PERIOD_AFTER.exec(text.slice(end, end + 40));
  const after = found?.slice(1).find((group) => group !== undefined);
  const lineStart = text.lastIndexOf('\n', start - 1) + 1;
  const before = PERIOD_BEFORE.exec(text.slice(Math.max(lineStart, start - 30), start))?.[0];
  const word = after ?? before?.match(/[a-z]+/iu)?.[0];
  if (!word) return {};
  return {
    period: periodOfWord(word),
    periodFromText: true,
  };
}

function withPeriod(salary: VacancySalary, text: string, match: RegExpMatchArray): VacancySalary {
  const start = match.index ?? 0;
  return { ...salary, ...periodNear(text, start, start + match[0].trimEnd().length) };
}

const SUFFIX = String.raw`([kKкК]${END}|[mM]${END}|million${END})?`;

/** «k» — тысячи; «M» и «million» — не зарплата. */
function scaled(raw: string, suffix: string | undefined): number | 'million' | undefined {
  if (suffix && /^(?:m|million)$/iu.test(suffix)) return 'million';
  const value = parseNumber(raw);
  return value !== undefined && suffix ? value * 1000 : value;
}

/** «$80k - $95k», «€60-80k» (общее «k» у вилки), «$120,000». `null` — сумма в миллионах. */
function matchMoney(
  text: string,
  sign: string,
  currency: string,
): VacancySalary | null | undefined {
  const mark = sign === '$' ? String.raw`\$` : sign;
  const match = text.match(
    new RegExp(
      String.raw`${mark}\s*(\d[\d\s,.]*)${SUFFIX}\s*(?:[-—–доto]+\s*${mark}?\s*(\d[\d\s,.]*)${SUFFIX})?`,
      'iu',
    ),
  );
  if (!match) return undefined;
  let from = scaled(match[1]!, match[2]);
  const to = match[3] ? scaled(match[3], match[4]) : undefined;
  if (from === 'million' || to === 'million') return null;
  // «€60-80k»: «k» у верхней границы относится и к нижней.
  if (from !== undefined && to !== undefined && !match[2] && match[4] && from < 1000) from *= 1000;
  if (!from && !to) return undefined;
  return withPeriod({ from, to, currency }, text, match);
}

export function parseSalaryText(text: string): VacancySalary | undefined {
  const usd = matchMoney(text, '$', 'USD');
  if (usd === null) return undefined;
  if (usd) return usd;

  const eur = matchMoney(text, '€', 'EUR');
  if (eur === null) return undefined;
  if (eur) return eur;

  const rurMatch = text.match(
    /(?:от|from)?\s*(\d[\d\s,.]*k?к?)\s*(?:[-—доto]+\s*(\d[\d\s,.]*k?к?))?\s*(?:руб|rur|rub|₽)/i,
  );
  if (rurMatch) {
    const from = parseNumberWithK(rurMatch[1]);
    const to = rurMatch[2] ? parseNumberWithK(rurMatch[2]) : undefined;
    if (from || to)
      return withPeriod(
        { from, to, currency: 'RUR', gross: !text.includes('на руки') },
        text,
        rurMatch,
      );
  }

  return undefined;
}

function parseNumber(raw: string): number | undefined {
  const clean = raw.replace(/[^\d]/g, '');
  const num = parseInt(clean, 10);
  return Number.isNaN(num) ? undefined : num;
}

function parseNumberWithK(raw: string): number | undefined {
  if (!raw) return undefined;
  const isK = /[kк]/i.test(raw);
  const clean = raw.replace(/[^\d]/g, '');
  const num = parseInt(clean, 10);
  if (Number.isNaN(num)) return undefined;
  return isK && num < 1000 ? num * 1000 : num;
}

const MIN_TECH_TERMS_FOR_TECH_ONLY = 3;

function keywordPattern(keyword: string): RegExp {
  if (keyword === 'Go') return GO_LANGUAGE;
  return new RegExp(`\\b${escapeRegExp(keyword)}\\b`, 'i');
}

export function extractSkillsFromText(text: string): string[] {
  const found = new Set<string>();
  for (const keyword of KNOWN_TECH_KEYWORDS) {
    if (keywordPattern(keyword).test(text)) {
      found.add(keyword);
    }
  }
  // Стек из трёх и больше терминов — техническая вакансия, её набор не трогаем.
  // У руководящей вакансии техтермин бывает один («AI»), и тогда без
  // управленческого словаря требования почти пустые (B307).
  if (found.size >= MIN_TECH_TERMS_FOR_TECH_ONLY) {
    return Array.from(found);
  }
  return Array.from(new Set([...found, ...extractManagementSkillsFromText(text)]));
}

function escapeRegExp(string: string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractJobTitleAndCompany(text: string) {
  const rawLines = text
    .split(/<br\s*\/?>|\n/)
    .map((l) => decodeFeedEntities(l.replace(/<[^>]+>/g, '').trim()))
    .filter(Boolean);

  return extractTelegramJobHeader(rawLines);
}

function extractExperienceLevel(text: string): string | undefined {
  if (/\b(?:intern|стажер|стажёр)\b/i.test(text)) return 'Junior / Intern';
  if (/\b(?:junior|джуниор|джун)\b/i.test(text)) return 'Junior';
  if (/\b(?:lead|team lead|tech lead|тимлид|техлид)\b/i.test(text)) return 'Lead';
  if (/\b(?:head of|director|vp of|c-level|cto|cpo|executive)\b/i.test(text)) return 'Executive';
  if (/\b(?:principal|staff|architect|архитектор)\b/i.test(text)) return 'Principal / Staff';
  if (/\b(?:senior|сеньор|сениор|сеньёр)\b/i.test(text)) return 'Senior';
  if (/\b(?:middle|мидл|миддл)\b/i.test(text)) return 'Middle';
  return undefined;
}

function extractEmploymentType(text: string): string | undefined {
  if (/\bpart-time|парт-тайм|частичная занятость|проектная\b/i.test(text))
    return 'Part-time / Project';
  if (/\bcontract|контракт|b2b|гпх|ип|самозанят\b/i.test(text)) return 'Contract / B2B';
  if (/\binternship|стажировка\b/i.test(text)) return 'Internship';
  return 'Full-time';
}

function extractContactInfo(text: string): string | undefined {
  const tgMatch = text.match(
    /(?:контакты|отклик|связь|apply|contact|hr|telegram|tg):\s*(@[a-zA-Z0-9_]{4,32}|\S+@\S+\.\S+|https:\/\/t\.me\/\S+)/i,
  );
  if (tgMatch) return tgMatch[1];
  const directUsername = text.match(/@[a-zA-Z0-9_]{5,32}/);
  if (directUsername) return directUsername[0];
  const directEmail = text.match(/[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+/);
  if (directEmail) return directEmail[0];
  return undefined;
}

function extractListUnderHeading(text: string, headings: string[]): string[] {
  const results: string[] = [];
  const lines = text.split(/<br\s*\/?>|\n/);
  let capturing = false;

  for (const rawLine of lines) {
    const clean = rawLine.replace(/<[^>]+>/g, '').trim();
    if (!clean) continue;

    const isHeader = headings.some((h) => clean.toLowerCase().includes(h.toLowerCase()));
    if (isHeader) {
      capturing = true;
      continue;
    }

    if (
      capturing &&
      /(?:требования|обязанности|условия|будет плюсом|стек|контакты|локация|зарплата):/i.test(clean)
    ) {
      capturing = false;
      continue;
    }

    if (capturing) {
      const item = clean.replace(/^[-•*–—]\s*/, '').trim();
      if (item.length > 3 && item.length < 250) {
        results.push(item);
      }
    }
  }

  return results.slice(0, 8);
}

function extractStructuredJobSections(text: string) {
  const responsibilities = extractListUnderHeading(text, [
    'обязанности',
    'задачи',
    'чем предстоит заниматься',
    'что предстоит делать',
    'responsibilities',
  ]);
  const qualifications = extractListUnderHeading(text, [
    'требования',
    'ожидания',
    'что нужно знать',
    'requirements',
    'qualifications',
    'стек',
  ]);
  const niceToHave = extractListUnderHeading(text, [
    'будет плюсом',
    'плюсом будет',
    'будет преимуществом',
    'nice to have',
    'желательно',
  ]);
  const benefits = extractListUnderHeading(text, [
    'условия',
    'мы предлагаем',
    'бенефиты',
    'что мы предлагаем',
    'benefits',
    'offering',
  ]);

  return {
    responsibilities: responsibilities.length > 0 ? responsibilities : undefined,
    qualifications: qualifications.length > 0 ? qualifications : undefined,
    niceToHave: niceToHave.length > 0 ? niceToHave : undefined,
    benefits: benefits.length > 0 ? benefits : undefined,
  };
}

/**
 * The post as a candidate reads it: paragraphs and bullet lines survive, only
 * runs of spaces inside a line collapse. Flattening everything to one line
 * glued «•» items together.
 */
export function telegramPostToReadableText(html: string): string {
  const lines = decodeFeedEntities(html.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]+>/g, ' '))
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((line) => line.replace(/[ \t\u00a0]+/g, ' ').trim());
  return lines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export interface TelegramJobPostMeta {
  postId: string;
  channelName: string;
  /**
   * The id the registry knows this source by. Writing `tg-<channel>` here
   * instead meant the pool counted these vacancies under no source at all,
   * and a later sync could never evict them (found on the B164 prod walk).
   */
  sourceId: string;
  postUrl: string;
  publishedAt: string;
  observedAt: string;
}

const REMOTE = /удал[её]н|remote|anywhere/iu;
/** «Не удаленка», «удалённая работа не предусмотрена», «not remote»: слово есть, удалённой работы нет. */
const NOT_REMOTE =
  /(?<!\p{L})(?:не|без|not|non|no)[\s-]+(?:удал[её]н\p{L}*|remote)|удал[её]н\p{L}*(?:\s+(?:работ|формат)\p{L}*)?\s+(?:нет(?!\p{L})|невозмож\p{L}*|не\s+(?:предусм|рассматр|предлаг|возмож)\p{L}*)/giu;

/**
 * The channel's HTML escapes its own characters; leaving them encoded put
 * `&nbsp;` and `&amp;` straight into the card the candidate reads (B164).
 */
function telegramPlainText(text: string): string {
  return decodeFeedEntities(
    text
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
  );
}

export function parseTelegramJobPost(
  text: string,
  meta: TelegramJobPostMeta,
): UnifiedVacancy | null {
  const cleanText = telegramPlainText(text);
  // Тип поста распознаётся отдельно: курс, резюме кандидата и дайджест не
  // становятся вакансиями, а пост, о котором продукт ничего не понял, не
  // выдаётся за вакансию (B164 срез 4).
  if (cleanText.length < 30 || classifyTelegramPost(cleanText) !== 'vacancy') return null;

  const { title, company } = extractJobTitleAndCompany(text);
  // Пост, в котором должность не прочитана, не становится вакансией: название
  // — это данные подбора, а не подпись, и выдумывать его нельзя (PRB-018).
  if (!title) return null;
  const salary = parseSalaryText(cleanText);
  const sections = extractStructuredJobSections(text);

  const fingerprint = calculateVacancyFingerprint({
    title,
    company,
    description: cleanText,
    salaryFrom: salary?.from,
    salaryTo: salary?.to,
    currency: salary?.currency,
  });

  return {
    id: `tg-${meta.channelName}-${meta.postId}`,
    fingerprint,
    title,
    company,
    isRemote: REMOTE.test(cleanText.replace(NOT_REMOTE, ' ')),
    salary,
    description: telegramPostToReadableText(text),
    requiredSkills: extractSkillsFromText(cleanText),
    experienceLevel: extractExperienceLevel(cleanText),
    employmentType: extractEmploymentType(cleanText),
    ...sections,
    contactInfo: extractContactInfo(text),
    fullDescription: decodeFeedEntities(text.replace(/<[^>]+>/g, '\n').trim()),
    postType: 'vacancy',
    url: meta.postUrl,
    provenance: {
      sourceType: 'telegram',
      sourceId: meta.sourceId,
      sourceUrl: meta.postUrl,
      channelName: meta.channelName,
      observedAt: meta.observedAt,
    },
    publishedAt: meta.publishedAt,
    status: 'active',
  };
}

export function parseTelegramChannelHtml(
  html: string,
  meta: { channelName: string; sourceId: string; observedAt: string },
): UnifiedVacancy[] {
  const vacancies: UnifiedVacancy[] = [];
  const messagePattern =
    /<div[^>]*class="[^"]*tgme_widget_message\b[^"]*"[^>]*data-post="([^"]+)"[\s\S]*?<div[^>]*class="[^"]*tgme_widget_message_text[^"]*"[^>]*>([\s\S]*?)<\/div>[\s\S]*?<time[^>]*datetime="([^"]+)"/gi;

  for (const match of html.matchAll(messagePattern)) {
    const postRef = match[1];
    const contentHtml = match[2];
    const datetime = match[3];
    const postId = postRef.split('/')[1] ?? postRef;
    const postUrl = `https://t.me/${postRef}`;

    const parsed = parseTelegramJobPost(contentHtml, {
      postId,
      channelName: meta.channelName,
      sourceId: meta.sourceId,
      postUrl,
      publishedAt: datetime,
      observedAt: meta.observedAt,
    });

    if (parsed) vacancies.push(parsed);
  }

  return vacancies;
}
