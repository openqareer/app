import { useId, useState, type FormEvent } from 'react';
import type { CandidateMemory } from '../../coach/coachApi';
import { Icon } from '../kit/Icon';
import { useIsMobile } from '../kit/useMediaQuery';
import { buildNodePath } from '../routes';
import { Link } from '../shell/Link';
import { ErrorRow } from './parts';
import type { FactDecision } from './useDialog';
import { t } from '../../../../shared/i18n/t';

export interface FactCardProps {
  readonly fact: CandidateMemory;
  readonly onDecide: (id: string, decision: FactDecision) => Promise<void>;
}

interface StepProps {
  readonly statement: string;
  readonly busy: boolean;
  readonly onDecide: (decision: FactDecision) => void;
  readonly onStep: (step: 'ask' | 'edit') => void;
}

function Ask({ statement, busy, onDecide, onStep }: StepProps) {
  return (
    <>
      <p className="ec-title">{t('Записать в профиль: {statement}', { statement })}</p>
      <div className="msg-acts act-row">
        <button
          className="btn is-write"
          type="button"
          disabled={busy}
          onClick={() => onDecide({ action: 'confirm' })}
        >
          {t('Верно')}
        </button>
        <button
          className="btn is-line"
          type="button"
          disabled={busy}
          onClick={() => onStep('edit')}
        >
          {t('Исправить')}
        </button>
        <button
          className="btn is-line"
          type="button"
          disabled={busy}
          onClick={() => onDecide({ action: 'delete' })}
        >
          {t('Не нужно')}
        </button>
      </div>
    </>
  );
}

function Edit({ statement, busy, onDecide, onStep }: StepProps) {
  const fieldId = useId();
  const [draft, setDraft] = useState(statement);
  function save(event: FormEvent) {
    event.preventDefault();
    const next = draft.trim();
    if (next) onDecide({ action: 'correct', statement: next });
  }
  return (
    <form className="field" onSubmit={save}>
      <label htmlFor={fieldId}>{t('Запись в профиль')}</label>
      <textarea
        id={fieldId}
        value={draft}
        disabled={busy}
        onChange={(event) => setDraft(event.target.value)}
      />
      <div className="msg-acts act-row">
        <button className="btn is-write" type="submit" disabled={busy || !draft.trim()}>
          {t('Сохранить')}
        </button>
        <button className="btn is-line" type="button" disabled={busy} onClick={() => onStep('ask')}>
          {t('Отмена')}
        </button>
      </div>
    </form>
  );
}

/** Решённая запись: на 390 с самой записью и переходом в профиль. */
function Saved({ statement }: { readonly statement: string }) {
  return (
    <p className="res-row fc-saved" role="status">
      <Icon name="checkc" />
      <span className="res-t">{t('Записано в профиль: {statement}', { statement })}</span>
      <Link className="btn is-quiet res-act" to={buildNodePath('s01')}>
        {t('Открыть в профиле')}
      </Link>
    </p>
  );
}

/**
 * Запись из разговора (макеты K1 и K7): в профиль попадает только после «Верно».
 * Ожидание, ошибка и результат — на месте карточки.
 */
export function FactCard({ fact, onDecide }: FactCardProps) {
  const [step, setStep] = useState<'ask' | 'edit'>('ask');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<FactDecision | null>(null);
  const mobile = useIsMobile();

  if (fact.status !== 'proposed') return <Saved statement={fact.statement} />;

  async function decide(decision: FactDecision) {
    setBusy(true);
    setFailed(null);
    try {
      await onDecide(fact.id, decision);
    } catch {
      setFailed(decision);
    } finally {
      setBusy(false);
    }
  }

  const Step = step === 'ask' ? Ask : Edit;
  return (
    <section
      className="ec fc"
      aria-label={t('Запись в профиль, нужно ваше решение')}
      aria-busy={busy}
    >
      <Step
        statement={fact.statement}
        busy={busy}
        onDecide={(decision) => void decide(decision)}
        onStep={(next) => {
          setFailed(null);
          setStep(next);
        }}
      />
      {failed ? (
        <ErrorRow
          text={t('Не сохранилось')}
          // Поправку повторяет «Сохранить»: повтор отсюда записал бы прежний текст.
          onRetry={mobile && failed.action !== 'correct' ? () => void decide(failed) : undefined}
        />
      ) : null}
    </section>
  );
}
