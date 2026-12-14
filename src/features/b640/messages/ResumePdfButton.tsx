import { useState } from 'react';
import { downloadResumeFile } from '../../site/resumeBuilder/resumeBuilderApi';
import { loadLetterResumePreview } from '../../vacancies/vacancyLetterResumePreview';
import { sheetFromDocument } from '../apply/model/resumeSheet';
import { Button, useToast } from '../kit';

const FAILED = 'Не удалось собрать резюме. Попробуйте ещё раз.';

/** «Резюме под вакансию, PDF» (g08c): версия под роль собирается по нажатию, не при показе письма. */
export function ResumePdfButton({ vacancyId }: { readonly vacancyId: string }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function download() {
    if (busy) return;
    setBusy(true);
    try {
      const { document } = await loadLetterResumePreview(vacancyId, null);
      if (!document) throw new Error(FAILED);
      await downloadResumeFile(sheetFromDocument(document), 'strict', 'pdf');
    } catch (reason) {
      toast.show({ text: reason instanceof Error ? reason.message : FAILED });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant="quiet" icon="download" busy={busy} onClick={() => void download()}>
      Резюме под вакансию, PDF
    </Button>
  );
}
