import PDFDocument from 'pdfkit';
import { loadResumeFonts } from './resumeFonts';
import { useFont } from './resumePdf';

const MARGIN_PT = 64;
const TEXT_PT = 11;
const LINE_GAP_PT = 3;
const INK = '#111111';

/** B922: письмо отклика файлом — для форм, где у письма поле-файл. */
export function renderLetterPdf(text: string): Promise<Buffer> {
  const doc = new PDFDocument({
    size: 'A4',
    margin: MARGIN_PT,
    // Как у резюме: запасной Helvetica в собранном сервере нет.
    font: null as unknown as string,
    // Свойства файла видит работодатель: ни программы, ни сервиса в них нет.
    info: { Title: 'Cover Letter', Creator: '', Producer: '' },
  });
  useFont(doc, 'regular', loadResumeFonts('sans').regular);
  const chunks: Buffer[] = [];
  return new Promise((resolve, reject) => {
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    try {
      doc.fontSize(TEXT_PT).fillColor(INK);
      doc.text(text.replace(/\r\n?/gu, '\n').trim(), { lineGap: LINE_GAP_PT });
      doc.end();
    } catch (error) {
      reject(error instanceof Error ? error : new Error(String(error)));
    }
  });
}
