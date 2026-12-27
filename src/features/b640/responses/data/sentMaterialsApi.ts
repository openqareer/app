import { t } from '../../../../../shared/i18n/t';
import type { SentMaterials } from '../../../../../shared/sentMaterials';
import { apiFetch, readData, throwApiError } from '../../../coach/apiClient';
import { saveFile } from '../../../site/resumeBuilder/resumeBuilderApi';
import { downloadApprovedResume } from '../../apply/model/approvedResumeFileApi';

export async function readSentMaterials(
  applicationId: string,
  signal?: AbortSignal,
): Promise<SentMaterials> {
  const response = await apiFetch(
    `/api/v1/candidate/applications/${encodeURIComponent(applicationId)}/sent-materials`,
    { method: 'GET', signal },
  );
  return readData<SentMaterials>(response);
}

/** Имя, под которым файл хранится: сервер отдаёт его в `filename*`. */
function fileNameOf(disposition: string | null): string {
  const encoded = /filename\*=UTF-8''([^;]+)/iu.exec(disposition ?? '')?.[1];
  return encoded ? decodeURIComponent(encoded) : t('Резюме');
}

/**
 * Резюме, ушедшее с откликом. Свой файл кандидата сохраняется как есть; снимок резюме хранится
 * данными, и PDF из него делает тот же сборщик, что при отправке, в том же шаблоне.
 */
export async function downloadSentResume(documentId: string): Promise<void> {
  const response = await apiFetch(
    `/api/v1/candidate/documents/${encodeURIComponent(documentId)}/download`,
  );
  if (!response.ok) await throwApiError(response);
  if (response.headers.get('content-type')?.startsWith('application/json')) {
    await downloadApprovedResume(documentId, 'pdf');
    return;
  }
  saveFile(await response.blob(), fileNameOf(response.headers.get('content-disposition')));
}
