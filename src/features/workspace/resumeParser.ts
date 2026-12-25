import {
  ROLE_TITLE_WORDS,
  SECTION_DELIMITERS,
  sectionLookahead,
} from './resumeParserConstants';
import { readsAsHeadline } from './resumeHeadline';
import { joinWrappedSentences } from './resumeLineWraps';
import { residenceFromResume } from './resumeResidence';
import {
  joinWrappedLines,
  readSplitDateColumn,
  readSplitHeader,
  SPLIT_START_LINE,
} from './resumeParserHhSplit';
import { normalizeResumeSourceText } from './resumeSourceText';
import { readDatedBlocks } from './resumeDatedBlocks';
import {
  headerBeforePeriod,
  isTitleOverEmployer,
  namesWholePlace,
  orderedPlace,
  readsAsSentence,
} from './resumePlaceHeader';
import type {
  ParsedResume,
  ParsedResumeExperience,
} from './resumeParserTypes';
import {
  cleanPeriodDates,
  HH_START_DATE_REGEX,
  normalizeDate,
  SINGLE_DATE_REGEX,
  type DetectedDateEntry,
} from './resumeParserDates';
import {
  extractAdditional,
  extractCourses,
  extractEducation,
  extractLanguages,
  extractRecommendations,
  extractHeadedSkills,
  extractSkills,
  extractTests,
} from './resumeParserSections';

export type {
  ParsedResume,
  ParsedResumeExperience,
  ParsedResumeEducation,
  ParsedResumeLanguage,
  ProfileFactDraft,
} from './resumeParserTypes';

const EXPERIENCE_HEADERS = new Set([
  'опыт работы',
  'профессиональный опыт',
  'experience',
  'work experience',
  'professional experience',
]);
const ABOUT_HEADERS = new Set(['краткое описание резюме', 'о себе', 'обо мне', 'about me', 'about', 'summary']);
const INLINE_ONLY_HEADERS = new Set(['знание языков', 'иностранные языки']);

/**
 * A candidate may open a place's description with «О себе …». Inside work
 * experience that is prose of the place, not the start of a section: read as a
 * heading, it swallowed every later place into «О себе» (owner report, 2026-10-27).
 */
function isDescriptionInsideExperience(
  currentHeader: string,
  matchedHeader: string,
  line: string,
  morePlacesFollow: boolean,
): boolean {
  return (
    EXPERIENCE_HEADERS.has(currentHeader.toLowerCase()) &&
    ABOUT_HEADERS.has(matchedHeader.toLowerCase()) &&
    (line.length > matchedHeader.length || morePlacesFollow)
  );
}

function lastPeriodLineIndex(lines: string[]): number {
  for (let i = lines.length - 1; i >= 0; i--) {
    const line = lines[i].trim();
    if (SPLIT_START_LINE.test(line) || SINGLE_DATE_REGEX.test(line) || HH_START_DATE_REGEX.test(line)) return i;
  }
  return -1;
}

/** hh.ru repeats «Имя • Резюме обновлено 27 октября 2026 в 09:39» at every page break. */
const HH_PAGE_FOOTER = /^.*Резюме обновлено \d{1,2}\s+[А-Яа-яЁё]+\s+\d{4}(?:\s+в\s+\d{1,2}:\d{2})?\s*$/gmu;

function appendSection(sections: Map<string, string>, header: string, body: string): void {
  const key = header.toLowerCase();
  const existing = sections.get(key);
  sections.set(key, existing ? `${existing}\n${body}` : body);
}

function parseDocumentSections(text: string): Map<string, string> {
  const sections = new Map<string, string>();
  const lines = text.split('\n');
  let currentHeader = '__preamble__';
  let currentLines: string[] = [];
  const lastPeriodLine = lastPeriodLineIndex(lines);

  for (const [index, rawLine] of lines.entries()) {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      currentLines.push('');
      continue;
    }
    const matchedHeader = SECTION_DELIMITERS.find((h) => {
      const hLow = h.toLowerCase();
      const tLow = trimmed.toLowerCase();
      return (
        tLow === hLow ||
        (tLow.startsWith(hLow) && /[\s:—–\d,(]/.test(tLow[hLow.length] || ''))
      );
    });
    if (matchedHeader && isDescriptionInsideExperience(currentHeader, matchedHeader, trimmed, index < lastPeriodLine)) {
      currentLines.push(rawLine);
      continue;
    }
    if (matchedHeader && INLINE_ONLY_HEADERS.has(matchedHeader.toLowerCase()) && trimmed.length > matchedHeader.length) {
      // hh.ru prints every language on the heading's own line, inside «Навыки»;
      // the skills that follow still belong to «Навыки», not to languages.
      appendSection(sections, matchedHeader, rawLine);
      continue;
    }
    if (matchedHeader) {
      if (currentLines.length > 0) {
        appendSection(sections, currentHeader, currentLines.join('\n').trim());
      }
      currentHeader = matchedHeader;
      const isStandalone = trimmed.toLowerCase().replace(/\s*:$/u, '') === matchedHeader.toLowerCase();
      currentLines = isStandalone ? [] : [rawLine];
    } else {
      currentLines.push(rawLine);
    }
  }

  if (currentLines.length > 0) {
    appendSection(sections, currentHeader, currentLines.join('\n').trim());
  }

  return sections;
}


// eslint-disable-next-line max-lines-per-function
export function parseResumeContent(rawText: string): ParsedResume {
  // The extractor hands over Markdown; every heuristic below assumes flat text.
  const cleanText = normalizeResumeSourceText(rawText)
    .replace(/Page \d+ of \d+/giu, '')
    .replace(/Страница \d+ из \d+/giu, '')
    .replace(HH_PAGE_FOOTER, '')
    .trim();
  const lines = cleanText.split('\n').map((line) => line.trim()).filter(Boolean);
  const sections = parseDocumentSections(cleanText);

  const preamble = sections.get('__preamble__') ?? '';
  const preambleLines = preamble.split('\n').map((l) => l.trim()).filter(Boolean);

  const contact = extractContacts(cleanText);
  const fullName = extractFullName(preambleLines.length > 0 ? preambleLines : lines, cleanText);

  const aboutRaw =
    sections.get('summary') ||
    sections.get('executive summary') ||
    sections.get('о себе') ||
    sections.get('краткое описание резюме') ||
    sections.get('обо мне') ||
    sections.get('about me') ||
    sections.get('about');
  const aboutText = aboutRaw ? aboutRaw.trim() : extractAbout(cleanText);
  const about = aboutText && joinWrappedSentences(aboutText);

  const expRaw =
    sections.get('experience') ||
    sections.get('опыт работы') ||
    sections.get('профессиональный опыт') ||
    sections.get('work experience') ||
    sections.get('professional experience');
  const experience = extractExperience(expRaw ?? (sections.size <= 2 ? cleanText : ''));
  const targetRole = extractTargetRole(
    preambleLines.length > 0 ? preambleLines : lines,
    cleanText,
    { fullName, hasExperience: experience.length > 0 },
  );

  const skillsRaw = [
    sections.get('top skills'),
    sections.get('skills'),
    sections.get('ключевые навыки'),
    sections.get('навыки'),
    sections.get('технические навыки'),
    sections.get('стек технологий'),
  ]
    .filter(Boolean)
    .join('\n');
  // B809: без раздела навыков весь текст в навыки не идёт — только блок под своим заголовком.
  const unsectioned = sections.size <= 2 ? extractHeadedSkills(cleanText) : [];
  const skills = skillsRaw ? extractSkills(skillsRaw) : unsectioned;

  const eduRaw =
    sections.get('education') ||
    sections.get('высшее образование') ||
    sections.get('образование');
  const education = eduRaw
    ? extractEducation(eduRaw)
    : extractEducation(sections.size <= 2 ? cleanText : '', {
        requireHeading: true,
      });

  const coursesRaw = [
    sections.get('certifications'),
    sections.get('сертификаты'),
    sections.get('электронные сертификаты'),
    sections.get('courses'),
    sections.get('курсы'),
    sections.get('повышение квалификации, курсы'),
    sections.get('повышение квалификации'),
  ]
    .filter(Boolean)
    .join('\n');
  const courses = extractCourses(coursesRaw ?? '');

  const testsRaw =
    sections.get('tests') ||
    sections.get('tests & exams') ||
    sections.get('тесты') ||
    sections.get('тесты, экзамены') ||
    sections.get('тестирования') ||
    sections.get('assessments');
  const tests = extractTests(testsRaw ?? '');

  const recsRaw =
    sections.get('recommendations') ||
    sections.get('references') ||
    sections.get('рекомендации');
  const recommendations = extractRecommendations(recsRaw ?? '');

  const langRaw =
    sections.get('languages') ||
    sections.get('знание языков') ||
    sections.get('иностранные языки') ||
    sections.get('языки');
  const languages = extractLanguages(langRaw ?? '');

  const additional = extractAdditional(cleanText);

  return {
    fullName,
    targetRole,
    about,
    contact,
    experience,
    skills,
    education,
    courses,
    tests,
    recommendations,
    languages,
    additional,
    rawText: cleanText,
  };
}

function extractContacts(text: string): ParsedResume['contact'] {
  const emailMatch = text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/u);
  const phoneMatch = text.match(/(?:\+7|\+?8|\+?\d{1,3})[\s(-]*\d{3}[\s)-]*\d{3}[\s-]*\d{2}[\s-]*\d{2}/u);
  const tgMatch = text.match(/(?:telegram|телеграм|tg):\s*@?([a-zA-Z0-9_]{4,32})|t\.me\/([a-zA-Z0-9_]{4,32})|(?:\s|^)@([a-zA-Z0-9_]{4,32})\b(?!\.[a-z])/iu);
  const tgUser = tgMatch?.[1] || tgMatch?.[2] || tgMatch?.[3];
  
  const links: string[] = [];
  const urlMatches = text.matchAll(/(?:https?:\/\/|www\.)[^\s)]+/giu);
  for (const match of urlMatches) {
    let url = match[0].replace(/[.,;)]+$/u, '');
    if (!url.startsWith('http')) url = `https://${url}`;
    if (!links.includes(url) && !url.includes('hh.ru/resume') && !url.includes('google.com')) {
      links.push(url);
    }
  }

  return {
    email: emailMatch?.[0],
    phone: phoneMatch?.[0],
    telegram: tgUser ? `@${tgUser.replace(/^@/u, '')}` : undefined,
    location: residenceFromResume(text),
    links: links.slice(0, 10),
  };
}

// eslint-disable-next-line max-lines-per-function
function extractFullName(lines: string[], text: string): string | undefined {
  // Check for explicit label first
  const nameLabelMatch = text.match(/(?:ФИО|Имя|Name):\s*([А-ЯЁA-Z][а-яёa-z]+(?:\s+[А-ЯЁA-Z][а-яёa-z]+)+)/iu);
  if (nameLabelMatch?.[1]) return nameLabelMatch[1].trim();

  // Common non-name words (skills, roles, categories)
  const nonNameWords = new Set([
    'management',
    'engineering',
    'architecture',
    'development',
    'marketing',
    'design',
    'operations',
    'solutions',
    'systems',
    'services',
    'software',
    'analytics',
    'analysis',
    'testing',
    'security',
    'product',
    'project',
    'technology',
    'consulting',
    'intelligence',
    'science',
    'learning',
    'leadership',
    'strategy',
    'transformation',
    'infrastructure',
    'platform',
    'database',
    'network',
    'professional',
    'working',
    'native',
    'bilingual',
    'certified',
    'certification',
    'certifications',
    'specialist',
    'specialization',
    'contact',
    'skills',
    'languages',
    'summary',
    'experience',
    'education',
  ]);

  for (let i = 0; i < Math.min(lines.length, 30); i++) {
    const line = lines[i]?.trim();
    if (!line) continue;
    const lower = line.toLowerCase();
    if (
      lower.includes('linkedin.com') ||
      lower.includes('@') ||
      lower.includes('http') ||
      lower.includes('+7') ||
      lower.startsWith('+') ||
      lower.includes('∙') ||
      lower.includes('page ')
    ) {
      continue;
    }
    const words = line.split(/\s+/u);
    if (words.length >= 2 && words.length <= 4) {
      const hasNonNameWord = words.some((w) => nonNameWords.has(w.toLowerCase()));
      if (hasNonNameWord) continue;

      if (/^[А-ЯЁ][а-яё]+\s+[А-ЯЁ][а-яё]+(?:\s+[А-ЯЁ][а-яё]+)?$/u.test(line)) {
        return line;
      }
      if (/^[A-Z][a-z]+\s+[A-Z][a-z]+(?:\s+[A-Z][a-z]+)?$/u.test(line)) {
        return line;
      }
      const capitals = i < 3 ? capitalsName(line) : undefined;
      if (capitals) return capitals;
    }
  }
  return undefined;
}

/** «ИВАНОВА МАРИЯ» at the top of the page is the name, not a heading of a section (B811). */
function capitalsName(line: string): string | undefined {
  if (!/^[А-ЯЁ]{2,}(?:-[А-ЯЁ]{2,})?(?:\s+[А-ЯЁ]{2,}(?:-[А-ЯЁ]{2,})?){1,2}$/u.test(line)) return undefined;
  if (SECTION_DELIMITERS.some((header) => header.toLowerCase() === line.toLowerCase())) return undefined;
  return line
    .toLowerCase()
    .replace(/(^|[\s-])(\p{L})/gu, (_match, lead: string, letter: string) => `${lead}${letter.toUpperCase()}`);
}

/**
 * Заголовок профиля LinkedIn — это витрина: «VP of Technology & Operations |
 * Ex-Co-Founder ($50M Exit) | Scaling Cloud…». Ролью работает первый отрезок;
 * остальное — регалии, и целиком, да ещё с висящей палкой на конце, это
 * попадало в поле «Целевая роль» на «Главной» (B179).
 */
function headlineRole(line: string): string {
  const [first] = line.split('|');
  const role = (first ?? line).replace(/[|·,;\s]+$/u, '').trim();
  return role.length > 2 ? role : line.trim();
}

/** Строка сразу под именем — если это не контакты, не пол и не заголовок раздела. */
function headlineUnderName(
  lines: string[],
  fullName: string | undefined,
  hasExperience: boolean,
): string | undefined {
  if (!fullName) return undefined;
  const nameIndex = lines.findIndex((l) => l.trim() === fullName.trim());
  if (nameIndex === -1) return undefined;
  for (let k = nameIndex + 1; k < Math.min(lines.length, nameIndex + 4); k++) {
    const nextLine = lines[k].trim();
    const lower = nextLine.toLowerCase();
    if (
      !SECTION_DELIMITERS.some((d) => d.toLowerCase() === lower) &&
      readsAsHeadline(nextLine, hasExperience) &&
      !lower.includes('linkedin.com') &&
      !lower.includes('@') &&
      !lower.includes('∙') &&
      !lower.startsWith('+') &&
      !/^(?:мужчина|женщина|man|woman)/iu.test(nextLine) &&
      nextLine.length > 3 &&
      nextLine.length < 150
    ) {
      return headlineRole(nextLine);
    }
  }
  return undefined;
}

function extractTargetRole(
  lines: string[],
  text: string,
  { fullName, hasExperience }: { fullName?: string; hasExperience: boolean },
): string | undefined {
  const roleLabelMatch = text.match(
    /(?:Желаемая должность и зарплата|Желаемая должность|Должность|Target role|Position|Title):\s*([^\n]+)|(?:Желаемая должность и зарплата|Желаемая должность)\s*\n+([^\n]+)/iu,
  );
  if (roleLabelMatch?.[1] || roleLabelMatch?.[2]) {
    const matched = (roleLabelMatch[1] || roleLabelMatch[2])
      .replace(/\s*·.*$/u, '')
      .replace(/\s*\d+.*$/u, '')
      .trim();
    if (matched.length > 2) return matched;
  }

  const underName = headlineUnderName(lines, fullName, hasExperience);
  if (underName) return underName;

  // Look for headline line right after name or before summary
  for (let i = 0; i < Math.min(lines.length, 25); i++) {
    const line = lines[i];
    if (!readsAsHeadline(line, hasExperience)) continue;
    if (line.includes('|') && line.length < 120 && !line.includes('@') && !line.includes('linkedin.com')) {
      return headlineRole(line);
    }
    if (
      /^(?:Руководитель|Директор|Lead|Head|VP|Chief|Senior|Middle|Product|Engineering|Software|Analyst|Manager|Specialist|Разработчик|Менеджер|Аналитик)/iu.test(
        line,
      ) &&
      line.length < 100
    ) {
      return line;
    }
  }
  return undefined;
}

function extractAbout(text: string): string | undefined {
  const lookahead = sectionLookahead('О себе');
  const regex = new RegExp(`(?:О себе|Обо мне|Summary|About me|About|Executive Summary)\\s*\\n+([\\s\\S]+?)${lookahead}`, 'iu');
  const match = text.match(regex);
  if (match?.[1]) {
    const cleaned = match[1].trim();
    if (cleaned.length >= 20) return cleaned;
  }
  return undefined;
}


/** Job-title words in the non-Russian cabinet languages, whole words only («Octopus» is not a CTO). */
const LATIN_TITLE_WORDS =
  /(?<!\p{L})(head|lead|director|manager|developer|engineer|specialist|officer|owner|architect|vp|cto|cio|ceo|coo|founder|consultant|analyst|designer|president|coordinator|supervisor|recruiter|accountant|\p{L}*leiter(in)?|\p{L}*entwickler(in)?|\p{L}*berater(in)?|geschäftsführer(in)?|directeur|directrice|responsable|chef|ingénieur|développeur|analyste|directora|gerente|jefe|jefa|ingeniero|ingeniera|desarrollador|analista|consultor|diretor|diretora|engenheiro|desenvolvedor|coordenador)(?!\p{L})/iu;

/** «Head of Delivery», «Jefe de ventas», «Chef de projet»: a phrase that opens as a title. */
const TITLE_OPENING =
  /^(?:(?:senior|junior|lead|principal|staff)\s+)?(?:head of|director of|vice president|vp|chief|chef d[e'’]|chef des|\p{L}*leiter(?:in)?|\p{L}*entwickler(?:in)?|geschäftsführer(?:in)?|directeur|directrice|responsable|ingénieure?|développeu(?:r|se)|analyste|directora?|diretora?|gerente|jef[ea]|ingenier[oa]|desarrollador[a]?|analista|consultora?|engenheir[oa]|desenvolvedora?|coordenadora?)(?!\p{L})/iu;

/** «Delivery Manager», «Tech Lead», «Software Engineer II»: a phrase that closes as a title. */
const TITLE_CLOSING =
  /(?<!\p{L})(?:head|lead|director|manager|developer|engineer|specialist|officer|owner|architect|vp|cto|cio|ceo|coo|founder|consultant|analyst|designer|president|coordinator|supervisor|recruiter|accountant|\p{L}*leiter(?:in)?|\p{L}*entwickler(?:in)?|\p{L}*berater(?:in)?|geschäftsführer(?:in)?)(?:\s+(?:i{1,3}|iv|v))?$/iu;

/**
 * English, German, Spanish, Portuguese and French resumes write «Title — Company, City» (B845).
 * The pair is swapped only when it cannot be read the Russian way: nothing Cyrillic on the right,
 * no city on the left, and the left is plainly a title («Head Hunter», «Lead Group» are not).
 */
function titleComesFirst(left: string, right: string): boolean {
  if (/\p{Script=Cyrillic}/u.test(right) || left.includes(',')) return false;
  const phrase = left.replace(/\s*\([^()]*\)$/u, '').trim();
  const isTitle = TITLE_OPENING.test(phrase) || TITLE_CLOSING.test(phrase);
  return isTitle && !LATIN_TITLE_WORDS.test(right);
}

/**
 * «Компания, город — должность» on one line names the whole place. Read as an employer alone,
 * it left the title to the next place's header, so every place got its neighbour's role.
 */
function splitOneLineHeader(
  line: string,
): { employer: string; title: string; location?: string } | null {
  const match = line.match(/^(.+?)\s+[—–]\s+(.+)$/u);
  if (!match) return null;
  const [, left, right] = match;
  const [place, title] = titleComesFirst(left, right) ? [right, left] : [left, right];
  const comma = place.lastIndexOf(',');
  const employer = (comma > 0 ? place.slice(0, comma) : place).trim();
  const location = comma > 0 ? place.slice(comma + 1).trim() : undefined;
  if (!employer || !title.trim()) return null;
  return { employer, title: title.trim(), ...(location ? { location } : {}) };
}

// eslint-disable-next-line max-lines-per-function
function extractExperience(text: string): ParsedResumeExperience[] {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const dated = readDatedBlocks(lines);
  if (dated) return dated;
  const results: ParsedResumeExperience[] = [];

  const dateEntries: DetectedDateEntry[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (SINGLE_DATE_REGEX.test(line)) {
      const match = line.match(SINGLE_DATE_REGEX)![0];
      const dates = cleanPeriodDates(match);
      const inlineTitle = line.replace(SINGLE_DATE_REGEX, '').replace(/\([^)]*\)/gu, '').trim();
      const head = headerBeforePeriod(line, SINGLE_DATE_REGEX);
      const place = head ? orderedPlace(head, splitOneLineHeader) : null;
      const title = place?.title ?? head ?? inlineTitle;
      dateEntries.push({
        lineIdx: i,
        startDate: dates.start,
        endDate: dates.end,
        current: dates.current,
        inlineTitle: title.length > 2 ? title : undefined,
        skipLines: 0,
        ...(head ? { placeOnDateLine: place ? 'ordered' : 'unordered' } : {}),
        ...(place ? { employer: place.employer, location: place.location } : {}),
      });
      continue;
    }

    const split = readSplitDateColumn(lines, i);
    if (split) {
      dateEntries.push(split);
      i += split.skipLines;
      continue;
    }

    const hhMatch = line.match(HH_START_DATE_REGEX);
    if (hhMatch && i + 1 < lines.length) {
      const nextLine = lines[i + 1];
      const endMatch = nextLine.match(/^(?:по настоящее время|наст\.\s*время|настоящее\s*время|present|current|(?:(?:[А-Яа-яЁёA-Za-z]+)\s+)?(?:19\d\d|20\d\d))/iu);
      if (endMatch) {
        const isCurrent = /настоящее|наст\.|present|current/iu.test(endMatch[0]);
        const startRaw = line.split(/\s*(?:—|-|–)\s*/u)[0];
        dateEntries.push({
          lineIdx: i,
          startDate: normalizeDate(startRaw),
          endDate: isCurrent ? undefined : normalizeDate(endMatch[0]),
          current: isCurrent,
          employer: hhMatch[1].trim(),
          skipLines: 1,
        });
      }
    }
  }

  if (dateEntries.length === 0) return [];

  for (let d = 0; d < dateEntries.length; d++) {
    const entry = dateEntries[d];
    const nextEntryIdx = d + 1 < dateEntries.length ? dateEntries[d + 1].lineIdx : lines.length;
    const prevEntryIdx = d > 0 ? dateEntries[d - 1].lineIdx : -1;

    let employer = entry.employer;
    let title = entry.inlineTitle;
    let bodyStartIdx = entry.lineIdx + 1 + entry.skipLines;
    let headerLocation: string | undefined = entry.location;
    let placeOnOneLine = entry.placeOnDateLine !== undefined;

    if ((!employer || !title) && !entry.headerAfterDate) {
      const headerLines: string[] = [];
      for (let k = entry.lineIdx - 1; k > prevEntryIdx; k--) {
        const l = lines[k];
        if (
          l.startsWith('•') ||
          l.startsWith('-') ||
          l.startsWith('*') ||
          l.startsWith('●') ||
          l.length > 90 ||
          l.endsWith('.') ||
          l.includes(';')
        ) {
          break;
        }
        if (/^(?:page \d+|\d+\s+yrs?|\d+\s+mos?|full-time|part-time|contract)/iu.test(l) && l.length < 30) {
          continue;
        }
        headerLines.unshift(l);
        // B936: «Компания — Должность» names the place alone; the line above is a bullet.
        const wholePlace =
          headerLines.length === 1 && !employer && !title && namesWholePlace(splitOneLineHeader(l));
        if (wholePlace || headerLines.length >= 2) {
          break;
        }
      }

      if (headerLines.length >= 2) {
        const [top, bottom] = headerLines;
        const swapped = !employer && !title && isTitleOverEmployer(top, bottom);
        if (!employer) employer = swapped ? bottom : top;
        if (!title) title = swapped ? top : bottom;
      } else if (headerLines.length === 1) {
        const oneLine = !employer && !title ? splitOneLineHeader(headerLines[0]) : null;
        if (oneLine) {
          employer = oneLine.employer;
          title = oneLine.title;
          headerLocation = oneLine.location;
          placeOnOneLine = true;
        } else if (!employer) employer = headerLines[0];
      }
    }

    if (entry.headerAfterDate && !title) {
      const header = readSplitHeader(lines, bodyStartIdx, nextEntryIdx);
      title = header.title;
      headerLocation ??= header.location;
      bodyStartIdx = header.bodyStartIdx;
    }

    // B936: with the order unread, the line under the period is a bullet, not the employer.
    if ((!employer || !title) && entry.placeOnDateLine !== 'unordered') {
      const candidates: string[] = [];
      // hh.ru already gave the employer on the date line, so the only thing
      // still missing is the title — and an industry line or a wrapped bullet
      // must not be mistaken for one (B178).
      let insideIndustryBlock = Boolean(employer) && !title;
      for (let k = bodyStartIdx; k < Math.min(nextEntryIdx, bodyStartIdx + 12); k++) {
        const l = lines[k];
        const isBullet =
          l.startsWith('•') || l.startsWith('-') || l.startsWith('*') || l.startsWith('●');
        // hh.ru prints the employer's industry list — with its own bullets —
        // between the dates and the job title, so a bullet before any candidate
        // means we are still inside that block and the title is still ahead
        // (B178). Once a candidate exists, a bullet is the body and we stop.
        if (isBullet) {
          if (candidates.length === 0) {
            insideIndustryBlock = true;
            continue;
          }
          break;
        }
        // Inside that block a wrapped bullet and the next industry line both
        // look like ordinary short lines, so only a line that reads as a role
        // name ends the search. Finding none leaves the title unset, exactly as
        // before this rule existed.
        if (insideIndustryBlock && !ROLE_TITLE_WORDS.test(l)) continue;
        if (/^\d+\s+(?:год|года|лет|месяц|месяца|месяцев)/iu.test(l)) continue;
        if (/^(?:Информационные технологии|Телекоммуникации|Финансовый сектор)/iu.test(l)) continue;
        // A sentence is the description of the role, never its name.
        if (l.length > 120) continue;
        candidates.push(l);
        if (candidates.length >= 2) break;
      }

      if (candidates.length >= 2) {
        const c0 = candidates[0];
        const c1 = candidates[1];
        const c1IsTitle =
          ROLE_TITLE_WORDS.test(
            c1,
          );
        const c0IsTitle =
          ROLE_TITLE_WORDS.test(
            c0,
          );

        if (!employer && !title) {
          if (c0IsTitle && !c1IsTitle) {
            title = c0;
            employer = c1;
          } else {
            employer = c0;
            title = c1;
          }
          bodyStartIdx = lines.indexOf(c1, bodyStartIdx) + 1;
        } else if (!title) {
          title = c0IsTitle ? c0 : c1;
          bodyStartIdx = lines.indexOf(title, bodyStartIdx) + 1;
        } else if (!employer) {
          employer = !c0IsTitle ? c0 : c1;
          bodyStartIdx = lines.indexOf(employer, bodyStartIdx) + 1;
        }
      } else if (candidates.length === 1) {
        const c0 = candidates[0];
        const c0IsTitle =
          ROLE_TITLE_WORDS.test(
            c0,
          );
        if (!title && c0IsTitle) {
          title = c0;
        } else if (!employer) {
          employer = c0;
        } else if (!title) {
          title = c0;
        }
        bodyStartIdx = lines.indexOf(c0, bodyStartIdx) + 1;
      }
    }

    let location: string | undefined = headerLocation;
    const bullets: string[] = [];
    const achievements: string[] = [];

    let nextHeaderLinesCount = 0;
    const next = dateEntries[d + 1];
    if (next && !next.headerAfterDate && next.placeOnDateLine !== 'ordered') {
      const headerMayFillLine = !next.employer && !next.inlineTitle;
      for (let k = nextEntryIdx - 1; k >= bodyStartIdx; k--) {
        const l = lines[k];
        if (l.startsWith('•') || l.startsWith('-') || l.startsWith('*') || l.startsWith('●') || l.length > 100 || readsAsSentence(l)) {
          break;
        }
        nextHeaderLinesCount++;
        if (nextHeaderLinesCount >= 2) break;
        if (headerMayFillLine && namesWholePlace(splitOneLineHeader(l))) break;
      }
    }
    const bodyEnd = nextEntryIdx - nextHeaderLinesCount;

    const body = lines.slice(bodyStartIdx, Math.max(bodyStartIdx, bodyEnd));
    for (const line of entry.headerAfterDate ? joinWrappedLines(body) : body) {
      if (/^(?:page \d+|\d+\s+yrs?|\d+\s+mos?|full-time|part-time|contract)/iu.test(line) && line.length < 30) {
        continue;
      }
      // A one-line header leaves no city line to expect: a longer line is a duty (B936).
      const mayBeCity = !placeOnOneLine || line.split(/\s+/u).length <= 3;
      if (!location && mayBeCity && !entry.headerAfterDate && !line.startsWith('•') && !line.startsWith('-') && !line.startsWith('●') && line.length < 50 && /^[A-Za-zА-Яа-яЁё\s,.-]+$/u.test(line)) {
        location = line;
        continue;
      }
      if (line.startsWith('•') || line.startsWith('-') || line.startsWith('*') || line.startsWith('●')) {
        const bulletText = line.replace(/^[•\-*●]\s*/u, '').trim();
        if (/\d+%|\d+x|вырос|увелич|сократ|запуст|достиг|growth|increas|reduc|built|launched|scaled/iu.test(bulletText)) {
          achievements.push(bulletText);
        } else {
          bullets.push(bulletText);
        }
      } else if (line.length > 20) {
        if (/\d+%|\d+x|вырос|увелич|сократ|запуст|достиг|growth|increas|reduc|built|launched|scaled/iu.test(line)) {
          achievements.push(line);
        } else {
          bullets.push(line);
        }
      }
    }

    results.push({
      title: title ?? '',
      employer: employer ?? '',
      location,
      startDate: entry.startDate,
      endDate: entry.endDate,
      current: entry.current,
      responsibilities: bullets,
      achievements,
    });
  }

  return results;
}


export { parsedResumeToDraft, parsedResumeToFactDrafts } from './resumeDraftMapper';
