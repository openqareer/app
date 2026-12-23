/**
 * B919: the builder's own PDF and DOCX keep their structure in the extracted
 * text (bold company and italic role in a PDF, tab stops in a Word file). It is
 * turned into marked lines, so the upload reads our files back field by field.
 */

export const JOB_MARK = '\u0001job';
export const EDUCATION_MARK = '\u0001edu';
export const MARK = '\u0001';

const YEAR = /(?:19|20)\d{2}/u;
/** A PDF puts the next place on the line of the previous bullet. */
const GLUED_PLACE =
  /[ \t]+(?=\*\*[^*\n]+\*\*[^*\n]*\*[^*\n]+\*[^\n]*(?:19|20)\d{2})/gu;
const PDF_JOB = /^\*\*(.+?)\*\*\s*(.*?)\s*\*([^*]+)\*\s+(.*(?:19|20)\d{2}.*)$/u;
const PDF_EDUCATION = /^\*\*(.+?)\*\*\s+((?:19|20)\d{2})(?:\s+\*([^*]+)\*)?$/u;
const WORD_ROW = /^\t([^\t]*)(?:\t([^\t]*))?$/u;

const job = (company: string, city: string, role: string): string =>
  [JOB_MARK, company, city, role].join(MARK);
const study = (school: string, year: string, degree: string): string =>
  [EDUCATION_MARK, school, year, degree].join(MARK);

interface Read {
  readonly lines: readonly string[];
  /** How many source lines were taken. */
  readonly used: number;
}

function pdfLine(line: string): Read | null {
  const place = PDF_JOB.exec(line);
  if (place) return { lines: [job(place[1], place[2], place[3]), place[4]], used: 1 };
  const school = PDF_EDUCATION.exec(line);
  return school ? { lines: [study(school[1], school[2], school[3] ?? '')], used: 1 } : null;
}

function wordRows(line: string, next = ''): Read | null {
  const first = WORD_ROW.exec(line);
  if (!first) return null;
  const [, left, right = ''] = first;
  const second = WORD_ROW.exec(next);
  if (second?.[2] && YEAR.test(second[2])) {
    return { lines: [job(left, right, second[1]), second[2]], used: 2 };
  }
  if (!/^(?:19|20)\d{2}$/u.test(right)) return null;
  const degree = second && !second[2] ? second[1] : '';
  return { lines: [study(left, right, degree)], used: degree ? 2 : 1 };
}

/** A PDF sets the degree on its own line under the school. */
const PDF_DEGREE = /(\*\*[^*\n]+\*\*[ \t]+(?:19|20)\d{2})[ \t]*\n\s*(\*[^*\n]+\*)[ \t]*$/gmu;

export function markOwnLayout(text: string): string {
  const source = text.replace(GLUED_PLACE, '\n').replace(PDF_DEGREE, '$1 $2').split('\n');
  const marked: string[] = [];
  for (let index = 0; index < source.length; ) {
    const read = pdfLine(source[index].trim()) ?? wordRows(source[index], source[index + 1]);
    marked.push(...(read?.lines ?? [source[index]]));
    index += read?.used ?? 1;
  }
  return marked.join('\n');
}
