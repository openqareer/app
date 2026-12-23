import { extractTextDocument } from '../../workspace/documentText';
import { extractPdfResume } from '../../workspace/pdfResume';
import { resumeFromText, type FileResume } from './resumeFromText';

export { monthYear } from './monthYear';
export { builderFromParsed, builderFromText, resumeFromText } from './resumeFromText';
export type { FileResume } from './resumeFromText';

/** PDF or DOCX, read entirely in the browser: the file never leaves the device. */
export async function readResumeFile(file: File): Promise<FileResume> {
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const text = isPdf ? (await extractPdfResume(file)).text : await extractTextDocument(file);
  return resumeFromText(text);
}
