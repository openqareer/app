import { useEffect } from 'react';
import {
  hideResumeImport,
  isResultWaiting,
  resetResumeImport,
  restoreResumeImport,
  useResumeImport,
} from '../profile/resumeImportStore';
import { Icon } from '../kit/Icon';
import { StatusLine } from '../kit/ResultLine';
import { useToast } from '../kit/Toast';
import { buildNodePath } from '../routes';
import { Link } from './Link';
import './resumeBanner-390.css';

/** Экраны, где ход разбора уже показан на месте. */
const OWN_STATUS = 'p04';
/** Экран результата: открыт — итог увиден. */
const RESULT = 'p06';

function Dismiss() {
  return (
    <button type="button" className="icon-btn" aria-label="Скрыть" onClick={resetResumeImport}>
      <Icon name="close" />
    </button>
  );
}

/** Итог разбора убирают из шапки с возможностью вернуть. */
function HideResult() {
  const toast = useToast();
  const hide = () => {
    hideResumeImport();
    toast.show({
      text: 'Итог разбора скрыт. Факты остались в профиле',
      undo: { label: 'Показать', onUndo: restoreResumeImport },
    });
  };
  return (
    <button type="button" className="btn is-quiet" onClick={hide}>
      Скрыть
    </button>
  );
}

/** B811: ход и итог разбора резюме там, где кандидат сейчас, со ссылкой на результат. */
export function ResumeImportBanner({ node }: { readonly node: string | null }) {
  const state = useResumeImport();
  const waiting = isResultWaiting(state);
  const seen = node === RESULT && waiting;
  // Выход из кабинета: итог чужой сессии не переносится.
  useEffect(() => resetResumeImport, []);
  useEffect(() => {
    if (seen) resetResumeImport();
  }, [seen]);
  const nothingToSay = !waiting && (state.step === 'idle' || state.step === 'done');
  if (nothingToSay || node === OWN_STATUS || seen) return null;
  return (
    <div className="rimp">
      {state.step === 'reading' ? <StatusLine state="wait" text="Читаем резюме…" /> : null}
      {waiting ? (
        <StatusLine
          state="ok"
          text="Резюме прочитано"
          action={
            <>
              <Link className="btn is-quiet" to={buildNodePath(RESULT)}>
                Проверить факты
              </Link>
              <HideResult />
            </>
          }
        />
      ) : null}
      {state.step === 'error' ? (
        <StatusLine
          state="err"
          text={state.message}
          action={
            <>
              <Link className="row-act" to={buildNodePath(OWN_STATUS)}>
                Загрузить снова
              </Link>
              <Dismiss />
            </>
          }
        />
      ) : null}
    </div>
  );
}
