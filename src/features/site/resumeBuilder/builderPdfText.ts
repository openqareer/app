/**
 * B919: the builder tells a company from a title by their bold and italic type,
 * which only the fast PDF engine keeps, so it asks for that engine itself. A
 * Russian CV is read as before.
 */
import { inspectPdfOffMainThread } from '../../workspace/pdfInspectorClient';
import { extractPdfResume } from '../../workspace/pdfResume';
import { isRussianResume } from './foreignResumeText';

export async function builderPdfText(file: File): Promise<string> {
  const read = await extractPdfResume(file);
  if (isRussianResume(read.text)) return read.text;
  // The text already read stays when the fast engine refuses the file.
  const marked = await extractPdfResume(file, { inspect: inspectPdfOffMainThread }).catch(
    () => read,
  );
  return marked.text;
}
