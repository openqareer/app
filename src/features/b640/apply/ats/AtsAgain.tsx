import { t } from '../../../../../shared/i18n/t';
import { useRef, useState } from 'react';
import { useAction } from '../../account/consentParts';
import { Button, StatusLine } from '../../kit';

/** Повтор неподтверждённого отклика: только после слов кандидата, что он не ушёл. */
export function AtsAgain({ onAgain }: { readonly onAgain: () => Promise<void> }) {
  const [asking, setAsking] = useState(false);
  const { busy, failed, run } = useAction(() => setAsking(false));
  if (!asking) {
    return (
      <div className="actions ap-state">
        <Button icon="send" onClick={() => setAsking(true)}>
          {t('Отправить снова')}
        </Button>
      </div>
    );
  }
  return (
    <>
      <StatusLine state="wait" text={t('Отклик точно не ушёл?')} />
      <div className="actions ap-state">
        <Button variant="primary" busy={busy} onClick={() => run(onAgain)}>
          {t('Не ушёл')}
        </Button>
        <Button variant="quiet" disabled={busy} onClick={() => setAsking(false)}>
          {t('Отмена')}
        </Button>
      </div>
      {failed ? <StatusLine state="err" text={t('Не получилось. Повторите.')} /> : null}
    </>
  );
}

/** B922: автоотклик на эту вакансию мог уйти: рукой он уходит только после ответа «Не ушёл». */
export function AutoUnconfirmed({ host, onAgain }: { readonly host: string; readonly onAgain: () => void }) {
  return (
    <>
      <StatusLine state="err" text={t('{host} не подтвердил отклик. Проверьте его на {host}.', { host })} />
      <AtsAgain onAgain={async () => onAgain()} />
    </>
  );
}

/** Ответ «Не ушёл» действует только для вакансии, про которую его дали. */
export function useRepeatAnswer(vacancyId: string) {
  const answered = useRef<string | null>(null);
  return {
    isRepeat: () => answered.current === vacancyId,
    allow: () => {
      answered.current = vacancyId;
    },
  };
}
