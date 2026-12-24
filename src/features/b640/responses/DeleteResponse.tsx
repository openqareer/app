import { useState } from 'react';
import { t } from '../../../../shared/i18n/t';
import { isManualApplication } from '../../../../shared/manualApplication';
import { deleteApplication, type ApplicationView } from '../../applications/applicationsApi';
import { apiErrorMessage } from '../../coach/apiClient';
import { Button, Dialog, StatusLine } from '../kit';

export interface DeleteResponseProps {
  readonly application: ApplicationView;
  readonly onDeleted: (applicationId: string) => void;
}

/** Название и компания словами подтверждения: «Product Manager · Snowflake». */
function subject(application: ApplicationView): string {
  return [application.vacancy?.title, application.vacancy?.company].filter(Boolean).join(' · ');
}

function useDelete(applicationId: string, onDeleted: (id: string) => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const run = () => {
    setBusy(true);
    setError(null);
    deleteApplication(applicationId)
      .then(() => onDeleted(applicationId))
      .catch((reason: unknown) => {
        setBusy(false);
        setError(apiErrorMessage(reason, t('Не получилось удалить. Повторите.')));
      });
  };
  return { busy, error, run, reset: () => setError(null) };
}

/** B943: «Удалить» с подтверждением — только у записи, внесённой вручную. */
export function DeleteResponse({ application, onDeleted }: DeleteResponseProps) {
  const [open, setOpen] = useState(false);
  const { busy, error, run, reset } = useDelete(application.id, onDeleted);
  if (!isManualApplication(application)) return null;
  const close = () => {
    reset();
    setOpen(false);
  };
  return (
    <div className="actions">
      <Button variant="quiet" icon="trash" onClick={() => setOpen(true)}>
        {t('Удалить')}
      </Button>
      <Dialog
        open={open}
        onClose={close}
        title={t('Удалить отклик?')}
        footer={
          <>
            <Button variant="danger" busy={busy} onClick={run}>
              {t('Удалить')}
            </Button>
            <Button onClick={close}>{t('Отмена')}</Button>
          </>
        }
      >
        <p>{t('«{name}» и вся его история исчезнут навсегда.', { name: subject(application) })}</p>
        {error ? <StatusLine state="err" text={error} /> : null}
      </Dialog>
    </div>
  );
}
