import { t } from '../../../../shared/i18n/t';
import { useState } from 'react';
import { saveFile } from '../../site/resumeBuilder/resumeBuilderApi';
import { readStoredLetter } from '../../vacancies/vacancyLetterApi';
import { loadLetterResumePreview } from '../../vacancies/vacancyLetterResumePreview';
import { loadAtsResume } from '../apply/ats/atsFacts';
import {
  downloadApprovedResume,
  downloadUnapprovedResume,
} from '../apply/model/approvedResumeFileApi';
import { Button, useToast } from '../kit';

const FAILED = t('Не удалось собрать резюме. Попробуйте ещё раз.');

/** «Резюме под вакансию, PDF» (g08c): версия под роль собирается по нажатию, не при показе письма. */
export function ResumePdfButton({ vacancyId }: { readonly vacancyId: string }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function download() {
    if (busy) return;
    setBusy(true);
    try {
      const { approval } = await readStoredLetter(vacancyId);
      const approved = approval?.resume ?? null;
      // Одобрено — то же, что уйдёт с откликом: свой файл кандидата или снимок.
      if (approved?.kind === 'general') {
        const file = await loadAtsResume(approved, '');
        if (!file) throw new Error(FAILED);
        const bytes = Uint8Array.from(atob(file.base64), (char) => char.charCodeAt(0));
        saveFile(new Blob([bytes], { type: file.type }), file.name);
        return;
      }
      if (approved) {
        await downloadApprovedResume(approved.documentId, 'pdf');
        return;
      }
      const { document } = await loadLetterResumePreview(vacancyId, null);
      if (!document) throw new Error(FAILED);
      await downloadUnapprovedResume(vacancyId, document, 'pdf');
    } catch (reason) {
      toast.show({ text: reason instanceof Error ? reason.message : FAILED });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant="quiet" icon="download" busy={busy} onClick={() => void download()}>
      {t('Резюме под вакансию, PDF')}
    </Button>
  );
}
