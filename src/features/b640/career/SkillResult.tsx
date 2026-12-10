import { useId, useState } from 'react';
import type {
  RoleSkillAssessmentRun,
  RoleSkillEvaluation,
} from '../../../../server/domain/roleSkillAssessment';
import { Button } from '../kit';

type RunCase = RoleSkillAssessmentRun['cases'][number];

export interface SkillResultProps {
  readonly record: RunCase & { readonly evaluation: RoleSkillEvaluation };
  readonly busy: boolean;
  readonly failed: boolean;
  readonly onNext: () => void;
  readonly onAgain: () => void;
  readonly onAppeal: (reason: string) => Promise<boolean>;
}

export function AppealField(props: {
  readonly busy: boolean;
  readonly onSend: (reason: string) => Promise<boolean>;
  /** Без отмены поле живёт в раскрывающемся блоке (1440). */
  readonly onCancel?: () => void;
}) {
  const id = useId();
  const [reason, setReason] = useState('');
  return (
    <div className="field" role="group" aria-label="Исправить оценку">
      <label htmlFor={id}>Что оценка упустила</label>
      <textarea id={id} value={reason} onChange={(event) => setReason(event.target.value)} />
      <div className="actions">
        <Button
          icon={props.onCancel ? 'send' : undefined}
          busy={props.busy}
          disabled={!reason.trim()}
          onClick={() => void props.onSend(reason)}
        >
          Отправить на пересмотр
        </Button>
        {props.onCancel ? (
          <Button variant="quiet" onClick={props.onCancel}>
            Отмена
          </Button>
        ) : null}
      </div>
    </div>
  );
}
