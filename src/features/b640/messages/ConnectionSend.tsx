import { VariantButton, VariantSwitch } from '../apply/VariantControls';
import { Button } from '../kit';
import { ResumePdfButton } from './ResumePdfButton';
import type { useContactMessage } from './useContactMessage';

type DraftState = ReturnType<typeof useContactMessage>;

export interface ConnectionContext {
  readonly company: string;
}

/** Шапка черновика связи (g08c): о чём письмо и «Закрыть» — черновик остаётся. */
export function ConnectionDraftHead({
  context,
  intro,
  onClose,
}: {
  readonly context: ConnectionContext;
  /** 2-й круг: просим познакомить, а не передать резюме. */
  readonly intro: boolean;
  readonly onClose: () => void;
}) {
  return (
    <div className="ln-dh">
      <p className="ln-dh-t">
        <b>{intro ? 'Попросить представить' : 'Попросить передать резюме'}</b> в «{context.company}»
      </p>
      <Button variant="quiet" onClick={onClose}>
        Закрыть
      </Button>
    </div>
  );
}

interface ConnectionSendProps {
  readonly state: DraftState;
  readonly sentLabel: string;
  readonly resumeVacancyId?: string;
}

/** «Скопировать и открыть LinkedIn», пояснение, отметка и резюме (g08c). */
export function ConnectionSend({ state, sentLabel, resumeVacancyId }: ConnectionSendProps) {
  const { message, pending } = state;
  const ready = Boolean(message && state.text.trim() && !state.variants.busy);
  return (
    <div className="ln-send">
      <button
        className="btn is-primary is-lg"
        type="button"
        disabled={!ready || pending}
        onClick={state.approve}
      >
        Скопировать и открыть LinkedIn
      </button>
      <p className="ln-send-s">
        Письмо собрано из вашего опыта, его можно поправить. Отправьте его в LinkedIn и нажмите «
        {sentLabel}».
      </p>
      <div className="ln-send-acts">
        <Button variant="quiet" disabled={!ready || pending} onClick={state.markWritten}>
          {sentLabel}
        </Button>
        {resumeVacancyId ? <ResumePdfButton vacancyId={resumeVacancyId} /> : null}
        {message && state.step === 'draft' ? (
          <>
            <VariantSwitch variants={state.variants} label="Варианты сообщения" />
            <VariantButton variants={state.variants} />
          </>
        ) : null}
        <Button variant="quiet" onClick={state.discard}>
          Не отправлять
        </Button>
      </div>
    </div>
  );
}
