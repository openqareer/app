import { extractTextDocument } from '../../workspace/documentText';
import { builderPdfText } from './builderPdfText';
import { resumeFromText, type FileResume } from './resumeFromText';

export { monthYear } from '../../../../shared/resumeBuilder/monthYear';
export { builderFromParsed, builderFromText, resumeFromText } from './resumeFromText';
export type { FileResume } from './resumeFromText';

/** PDF or DOCX, read entirely in the browser: the file never leaves the device. */
export async function readResumeFile(file: File): Promise<FileResume> {
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const text = isPdf ? await builderPdfText(file) : await extractTextDocument(file);
  return resumeFromText(text);
}
