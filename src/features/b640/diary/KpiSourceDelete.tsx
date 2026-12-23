import { t } from '../../../../shared/i18n/t';
import { useState } from 'react';
import type { CareerDiaryKpiImport } from '../../../../shared/careerDiaryKpi';
import { Button } from '../kit/Button';
import { Dialog } from '../kit/Dialog';
import { StatusLine } from '../kit/ResultLine';
import { deleteKpiSource } from './diaryApi';

const WHAT = { text: t('текст'), table: t('файл'), photo: t('фото') } as const;

/** Удаление загруженного исходника по запросу кандидата; черновик и цели остаются. */
export function KpiSourceDelete({ draft }: { readonly draft: CareerDiaryKpiImport }) {
  const [removed, setRemoved] = useState(false);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const what = WHAT[draft.sourceKind];
  if (removed) return <StatusLine state="ok" text={t('Загруженный {what} удалён', { what })} />;
  // Хранить нечего — ни ссылки, ни сообщения об удалении, которого не было.
  if (!draft.sourceStored) return null;
  async function remove() {
    setBusy(true);
    setFailed(false);
    try {
      await deleteKpiSource(draft.id);
      setRemoved(true);
      setOpen(false);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  const footer = (
    <>
      <Button variant="primary" icon="trash" busy={busy} onClick={() => void remove()}>
        {t('Удалить')}
      </Button>
      <Button onClick={() => setOpen(false)}>{t('Отмена')}</Button>
    </>
  );
  return (
    <>
      <p className="kd-file">
        <button className="row-act" type="button" onClick={() => setOpen(true)}>
          {t('Удалить загруженный {what}', { what })}
        </button>
      </p>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title={t('Удалить загруженный {what}?', { what })}
        footer={footer}
      >
        <p>{t('Строки на проверке и принятые цели останутся.')}</p>
        {failed ? <StatusLine state="err" text={t('Не удалилось')} /> : null}
      </Dialog>
    </>
  );
}
