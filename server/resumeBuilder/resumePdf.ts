import PDFDocument from 'pdfkit';
import {
  compactBuilderResume,
  contactLine,
  jobPeriod,
  resumeFileLocale,
  resumeHeadings,
  resumePageSize,
  tailSections,
  type BuilderResume,
  type ResumeTemplate,
} from '../../shared/resumeBuilder/model';
import { loadResumeFonts, type ResumeFontFamily } from './resumeFonts';
import { RESUME_PHOTO_GAP_PT, RESUME_PHOTO_PT, type ResumePhoto } from './resumePhoto';
import { TEMPLATE_STYLES, type TemplateStyle } from './templateStyle';

type Doc = InstanceType<typeof PDFDocument>;

const INK = '#111111';
/** A text up to this many lines is never split between pages. */
const WHOLE_TEXT_LINES = 3;
/** Space a section title takes under its text line. */
const SECTION_RULE_GAP = 4;
/** One glyph per letter: with ligatures some resume readers lose letters («frst», «Oficer»). */
const ONE_GLYPH_PER_LETTER = { liga: false, clig: false, rlig: false };

/** The part of an embedded pdfkit font that turns text into glyphs; its typings do not have it. */
interface ShapedFont {
  layoutRun(text: string, features?: object): unknown;
}

/**
 * Ligatures are switched off in the font itself: with `features` in the text options pdfkit skips
 * its word cache and shapes every line again each time its height is asked.
 */
export function useFont(doc: Doc, name: string, bytes: Buffer): void {
  doc.registerFont(name, bytes);
  doc.font(name);
  const font = (doc as unknown as { readonly _font: ShapedFont })._font;
  const shape = font.layoutRun.bind(font);
  font.layoutRun = (text) => shape(text, ONE_GLYPH_PER_LETTER);
}

const hex = (value: string) => `#${value}`;

function contentWidth(doc: Doc, style: TemplateStyle): number {
  return doc.page.width - style.margin * 2;
}

/** Фото справа вверху; текст шапки уже на его ширину. Возвращает нижний край фото. */
function headPhoto(doc: Doc, style: TemplateStyle, photo: ResumePhoto | null): number {
  if (!photo) return 0;
  const x = style.margin + contentWidth(doc, style) - RESUME_PHOTO_PT;
  doc.image(photo.bytes, x, style.margin, {
    fit: [RESUME_PHOTO_PT, RESUME_PHOTO_PT],
    align: 'center',
    valign: 'center',
  });
  return style.margin + RESUME_PHOTO_PT;
}

function head(
  doc: Doc,
  resume: BuilderResume,
  style: TemplateStyle,
  photo: ResumePhoto | null,
): void {
  const align = style.centeredHead ? 'center' : 'left';
  const name = style.nameUpper ? resume.fullName.toUpperCase() : resume.fullName;
  const photoBottom = headPhoto(doc, style, photo);
  const width = contentWidth(doc, style) - (photo ? RESUME_PHOTO_PT + RESUME_PHOTO_GAP_PT : 0);
  doc.x = style.margin;
  doc.y = style.margin;
  doc.font('bold').fontSize(style.nameSize).fillColor(INK);
  doc.text(name || ' ', {
    align,
    width,
    characterSpacing: style.nameUpper ? 1 : 0,
  });
  if (style.showTitle && resume.title) {
    doc
      .font('bold')
      .fontSize(style.bodySize + 2)
      .fillColor(hex(style.accent));
    doc.text(resume.title, { align, width });
  }
  const contacts = contactLine(resume);
  if (contacts) {
    doc
      .font('regular')
      .fontSize(style.bodySize - 0.5)
      .fillColor(hex(style.muted));
    doc.moveDown(0.2).text(contacts, { align, width });
  }
  doc.y = Math.max(doc.y, photoBottom);
}

/** Starts a new page when the next `height` points do not fit on this one. */
function keepTogether(doc: Doc, height: number, style: TemplateStyle): void {
  if (doc.y + height > doc.page.height - style.margin) doc.addPage();
}

/** `next` is the height of the start of the section: a title never stays alone at the bottom. */
function section(doc: Doc, title: string, next: number, style: TemplateStyle): void {
  doc.moveDown(style.sectionGap / style.bodySize);
  doc.font('bold').fontSize(style.sectionSize);
  keepTogether(doc, doc.currentLineHeight(true) + SECTION_RULE_GAP + next, style);
  doc.fillColor(hex(style.accent));
  doc.text(style.sectionUpper ? title.toUpperCase() : title, {
    characterSpacing: style.sectionUpper ? 0.6 : 0,
  });
  if (style.sectionRule) {
    const y = doc.y + 1;
    doc
      .moveTo(style.margin, y)
      .lineTo(style.margin + contentWidth(doc, style), y)
      .lineWidth(0.8)
      .strokeColor(INK)
      .stroke();
    doc.y = y + SECTION_RULE_GAP - 1;
  } else {
    doc.moveDown(0.15);
  }
}

/** Width the text on the right of a split line takes. */
function rightWidthOf(doc: Doc, right: string, style: TemplateStyle): number {
  doc.font('regular').fontSize(style.bodySize);
  return right ? doc.widthOfString(right) + 4 : 0;
}

function splitHeight(
  doc: Doc,
  left: string,
  right: string,
  font: string,
  style: TemplateStyle,
): number {
  const width = contentWidth(doc, style) - rightWidthOf(doc, right, style);
  doc.font(font);
  return Math.max(doc.heightOfString(left, { width }), doc.currentLineHeight(true));
}

/** A line with text on the left and, on the same baseline, text on the right. */
function split(doc: Doc, left: string, right: string, font: string, style: TemplateStyle): void {
  const width = contentWidth(doc, style);
  // Both halves share one page: a break between them would leave a page with a single line.
  keepTogether(doc, splitHeight(doc, left, right, font, style), style);
  const rightWidth = rightWidthOf(doc, right, style);
  doc.font(font);
  const top = doc.y;
  doc.fillColor(INK).text(left, style.margin, top, {
    width: width - rightWidth,
  });
  const after = doc.y;
  if (right) {
    doc.font('regular').fillColor(hex(style.muted));
    doc.text(right, style.margin, top, { width, align: 'right' });
  }
  doc.x = style.margin;
  doc.y = Math.max(after, doc.y);
}

interface TextLayout {
  readonly width: number;
  readonly lineGap: number;
  readonly indent?: number;
}

/** Height that must stay on one page: a text of up to three lines whole, a longer one its first two lines. */
function textHold(doc: Doc, text: string, layout: TextLayout, style: TemplateStyle): number {
  doc.font('regular').fontSize(style.bodySize);
  const line = doc.currentLineHeight(true) + layout.lineGap;
  const height = doc.heightOfString(text, layout);
  // The gap after the last line may fall into the margin.
  const whole = height < line * (WHOLE_TEXT_LINES + 0.5);
  return (whole ? height : line * 2) - layout.lineGap;
}

const bulletText = (item: string) => `•  ${item}`;
const bulletLayout = (doc: Doc, style: TemplateStyle): TextLayout => ({
  width: contentWidth(doc, style) - 8,
  lineGap: style.lineGap,
  indent: -8,
});
const bulletHold = (doc: Doc, item: string, style: TemplateStyle) =>
  textHold(doc, bulletText(item), bulletLayout(doc, style), style);

function bullets(doc: Doc, items: readonly string[], style: TemplateStyle): void {
  for (const item of items) {
    keepTogether(doc, bulletHold(doc, item, style), style);
    doc.font('regular').fontSize(style.bodySize).fillColor(INK);
    doc.text(bulletText(item), style.margin + 8, doc.y, bulletLayout(doc, style));
  }
  doc.x = style.margin;
}

function paragraph(doc: Doc, title: string, lines: readonly string[], style: TemplateStyle): void {
  const layout = {
    width: contentWidth(doc, style),
    lineGap: style.lineGap,
  };
  const [first] = lines;
  section(doc, title, first ? textHold(doc, first, layout, style) : 0, style);
  for (const text of lines) {
    keepTogether(doc, textHold(doc, text, layout, style), style);
    doc.font('regular').fontSize(style.bodySize).fillColor(INK).text(text, layout);
  }
}

type Job = BuilderResume['jobs'][number];

/** Company, role and the start of the first bullet share a page: a job never starts at the very bottom. */
function jobHeadHeight(
  doc: Doc,
  job: Job,
  lang: BuilderResume['lang'],
  style: TemplateStyle,
): number {
  const [first] = job.bullets;
  return (
    splitHeight(doc, job.company || job.role, job.city, 'bold', style) +
    splitHeight(doc, job.company ? job.role : '', jobPeriod(job, lang), 'italic', style) +
    (first ? bulletHold(doc, first, style) : 0)
  );
}

/** School, year and degree of one entry share a page. */
function schoolHeight(
  doc: Doc,
  item: BuilderResume['education'][number],
  style: TemplateStyle,
): number {
  const school = splitHeight(doc, item.school, item.year, 'bold', style);
  return school + (item.degree ? splitHeight(doc, item.degree, '', 'italic', style) : 0);
}

function body(doc: Doc, resume: BuilderResume, style: TemplateStyle): void {
  const titles = resumeHeadings(resume);
  if (resume.about?.trim()) paragraph(doc, titles.about, [resume.about.trim()], style);
  if (style.showResults && resume.results.length) {
    const [first] = resume.results;
    section(doc, titles.results, first ? bulletHold(doc, first, style) : 0, style);
    bullets(doc, resume.results, style);
  }
  if (resume.jobs.length) {
    section(doc, titles.jobs, jobHeadHeight(doc, resume.jobs[0]!, resume.lang, style), style);
    resume.jobs.forEach((job, index) => {
      if (index > 0) doc.moveDown(0.4);
      keepTogether(doc, jobHeadHeight(doc, job, resume.lang, style), style);
      split(doc, job.company || job.role, job.city, 'bold', style);
      split(doc, job.company ? job.role : '', jobPeriod(job, resume.lang), 'italic', style);
      bullets(doc, job.bullets, style);
    });
  }
  if (resume.education.length) {
    section(doc, titles.education, schoolHeight(doc, resume.education[0]!, style), style);
    for (const item of resume.education) {
      keepTogether(doc, schoolHeight(doc, item, style), style);
      split(doc, item.school, item.year, 'bold', style);
      if (item.degree) split(doc, item.degree, '', 'italic', style);
    }
  }
  for (const item of tailSections(resume)) paragraph(doc, item.title, item.lines, style);
}

/** Pages in a PDF made by renderResumePdf: page objects, not the page tree. */
export function countPdfPages(pdf: Buffer): number {
  return (pdf.toString('latin1').match(/\/Type \/Page\b/gu) ?? []).length;
}

/** An empty document of the resume's sheet; its fonts are set by the caller. */
function openSheet(resume: BuilderResume, style: TemplateStyle, compress: boolean): Doc {
  const { width, height } = resumePageSize(resume);
  return new PDFDocument({
    size: [width, height],
    margin: style.margin,
    compress,
    // No default font: Helvetica would read an AFM file that the bundled server does not carry,
    // and any other one replaces the current font on every new page.
    font: null as unknown as string,
    lang: resumeFileLocale(resume),
    info: {
      Title: resume.fullName
        ? `${resumeHeadings(resume).file} — ${resume.fullName}`
        : resumeHeadings(resume).file,
      Creator: 'OpenQareer',
    },
  });
}

function useFonts(doc: Doc, family: ResumeFontFamily): void {
  const fonts = loadResumeFonts(family);
  useFont(doc, 'regular', fonts.regular);
  useFont(doc, 'bold', fonts.bold);
  useFont(doc, 'italic', fonts.italic);
}

/** Fonts already set up in a pdfkit document; its typings do not have them. */
interface WithFonts {
  _fontFamilies: Record<string, unknown>;
}

/** After this many measurements the fonts are read again: the words they have shaped do not pile up. */
const MEASUREMENTS_PER_FONTS = 200;
const measuringFonts = new Map<
  ResumeFontFamily,
  { readonly fonts: WithFonts['_fontFamilies']; readonly left: number }
>();

/** Fonts belong to an empty document, so no resume stays in memory with them. */
function readMeasuringFonts(family: ResumeFontFamily): WithFonts['_fontFamilies'] {
  const empty = new PDFDocument({ font: null as unknown as string });
  useFonts(empty, family);
  return (empty as unknown as WithFonts)._fontFamilies;
}

/** Reading a font costs more than the whole layout, so measurements share it. */
function useMeasuringFonts(doc: Doc, { family }: TemplateStyle): void {
  const known = measuringFonts.get(family);
  const { fonts, left } =
    known && known.left > 0
      ? known
      : { fonts: readMeasuringFonts(family), left: MEASUREMENTS_PER_FONTS };
  (doc as unknown as WithFonts)._fontFamilies = fonts;
  measuringFonts.set(family, { fonts, left: left - 1 });
}

/** Pages the PDF of this resume takes: the same layout, without writing the file. */
export function measureResumePages(input: BuilderResume, template: ResumeTemplate): number {
  const resume = compactBuilderResume(input);
  const style = TEMPLATE_STYLES[template];
  const doc = openSheet(resume, style, false);
  let pages = 1;
  doc.on('pageAdded', () => {
    pages += 1;
  });
  useMeasuringFonts(doc, style);
  head(doc, resume, style, null);
  body(doc, resume, style);
  return pages;
}

/** A real PDF with embedded Cyrillic fonts, A4 or Letter, text selectable for ATS. */
export function renderResumePdf(
  input: BuilderResume,
  template: ResumeTemplate,
  photo: ResumePhoto | null = null,
): Promise<Buffer> {
  const resume = compactBuilderResume(input);
  const style = TEMPLATE_STYLES[template];
  const doc = openSheet(resume, style, true);
  useFonts(doc, style.family);
  const chunks: Buffer[] = [];
  return new Promise((resolve, reject) => {
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    try {
      head(doc, resume, style, photo);
      body(doc, resume, style);
      doc.end();
    } catch (error) {
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
}
