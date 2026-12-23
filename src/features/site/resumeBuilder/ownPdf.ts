/**
 * B919: a PDF made by the builder. Only such a file goes to the fast engine,
 * whose text keeps bold and italic; other files are read as before.
 */

/** `renderResumePdf` sets the Creator; pdfkit writes it as an object of its own. */
const CREATOR = /\/Creator (?:\(OpenQareer\)|(\d+) 0 R)/u;
const PAGE_MARK = /<!--\s*Page\s+\d+\s*-->/giu;

export async function isOwnResumePdf(file: File): Promise<boolean> {
  const raw = new TextDecoder('latin1').decode(await file.arrayBuffer());
  const found = CREATOR.exec(raw);
  if (!found) return false;
  return !found[1] || new RegExp(`(?<!\\d)${found[1]} 0 obj\\s+\\(OpenQareer\\)`, 'u').test(raw);
}

/** The fast engine writes a comment before each page; it is not part of the CV. */
export const withoutPageMarks = (text: string): string => text.replace(PAGE_MARK, '');
