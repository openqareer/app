import type { ApprovedResumeFile, LetterFile } from '../../../../../shared/approvedResumeFile';
import { apiFetch, readDataObject } from '../../../coach/apiClient';
import { downloadResumeFile, saveFile } from '../../../site/resumeBuilder/resumeBuilderApi';
import type { ExportFormat } from '../../../site/resumeBuilder/resumeBuilderStorage';
import type { ResumeDocument } from '../../../resume/resumeTypes';
import { sheetFromDocument } from '../../../../../shared/resumeBuilder/documentSheet';
import { getResumeEdits, templateSaved } from './resumeEditsApi';

/** Одобренное резюме отклика; шаблон определяет сервер по сохранённому выбору (B975). */
export async function approvedResumeFile(
  documentId: string,
  format: ExportFormat,
): Promise<ApprovedResumeFile> {
  await templateSaved();
  const response = await apiFetch(
    `/api/v1/candidate/approved-resumes/${encodeURIComponent(documentId)}/file`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ format }),
    },
  );
  return readDataObject<ApprovedResumeFile>(response);
}

/** Одобренное письмо отклика в PDF; другой текст сервер не соберёт. */
export async function letterFile(applicationId: string, text: string): Promise<LetterFile> {
  const path = `/api/v1/candidate/applications/${encodeURIComponent(applicationId)}/letter-file`;
  const response = await apiFetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });
  return readDataObject<LetterFile>(response);
}

export async function downloadApprovedResume(
  documentId: string,
  format: ExportFormat,
): Promise<void> {
  const { fullName, type, base64 } = await approvedResumeFile(documentId, format);
  const bytes = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
  saveFile(new Blob([bytes], { type }), `${fullName.trim() || 'resume'}.${format}`);
}

/** Резюме ещё не одобрено: тот же лист и сохранённый шаблон, что на шаге «Резюме». */
export async function downloadUnapprovedResume(
  vacancyId: string,
  document: ResumeDocument,
  format: ExportFormat,
): Promise<void> {
  await templateSaved();
  const { template } = await getResumeEdits(vacancyId);
  await downloadResumeFile(sheetFromDocument(document), template, format);
}
