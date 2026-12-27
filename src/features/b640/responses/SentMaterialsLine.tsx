import { useEffect, useState } from 'react';
import { t } from '../../../../shared/i18n/t';
import type { SentMaterials } from '../../../../shared/sentMaterials';
import { Button, Dialog, useToast } from '../kit';
import { downloadSentResume, readSentMaterials } from './data/sentMaterialsApi';

const NONE: SentMaterials = { letter: null, resume: null };

function useSentMaterials(applicationId: string): SentMaterials {
  const [loaded, setLoaded] = useState({ applicationId, materials: NONE });
  useEffect(() => {
    const controller = new AbortController();
    readSentMaterials(applicationId, controller.signal).then(
      (materials) => setLoaded({ applicationId, materials }),
      // Сбой чтения не прячет историю: событие отправки остаётся без ссылок.
      () => setLoaded({ applicationId, materials: NONE }),
    );
    return () => controller.abort();
  }, [applicationId]);
  return loaded.applicationId === applicationId ? loaded.materials : NONE;
}

interface LetterDialogProps {
  readonly body: string;
  readonly open: boolean;
  readonly onClose: () => void;
}

/** Ушедшее письмо только читают и копируют. */
function LetterDialog({ body, open, onClose }: LetterDialogProps) {
  const toast = useToast();
  const copy = () => {
    const failed = () => toast.show({ text: t('Не получилось скопировать') });
    try {
      void navigator.clipboard
        .writeText(body)
        .then(() => toast.show({ text: t('Текст скопирован') }), failed);
    } catch {
      failed();
    }
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('Письмо')}
      className="v4-text-dlg"
      footer={
        <Button icon="copy" onClick={copy}>
          {t('Скопировать')}
        </Button>
      }
    >
      <div className="pf-db v4-tx">
        <p className="od-sent-letter">{body}</p>
      </div>
    </Dialog>
  );
}

/** B963: «Отправлено: письмо · резюме» под событием отправки. Ничего не уходило — строки нет. */
export function SentMaterialsLine({ applicationId }: { readonly applicationId: string }) {
  const { letter, resume } = useSentMaterials(applicationId);
  const [reading, setReading] = useState(false);
  const toast = useToast();
  if (!letter && !resume) return null;
  const openResume = (documentId: string) => {
    void downloadSentResume(documentId).catch(() =>
      toast.show({ text: t('Не получилось открыть резюме.') }),
    );
  };
  return (
    <small className="od-sent">
      {t('Отправлено:')}{' '}
      {letter ? (
        <button
          type="button"
          className="row-act"
          aria-haspopup="dialog"
          onClick={() => setReading(true)}
        >
          {t('письмо')}
        </button>
      ) : null}
      {letter && resume ? ' · ' : null}
      {resume ? (
        <button type="button" className="row-act" onClick={() => openResume(resume.documentId)}>
          {t('резюме')}
        </button>
      ) : null}
      {letter ? (
        <LetterDialog body={letter.body} open={reading} onClose={() => setReading(false)} />
      ) : null}
    </small>
  );
}
