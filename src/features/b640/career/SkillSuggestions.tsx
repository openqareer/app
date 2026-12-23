import { t } from '../../../../shared/i18n/t';
import type { RoleSkillAssessmentRun } from '../../../../server/domain/roleSkillAssessment';
import type { RoleSkillAssessmentUiState } from '../../skills/roleSkillAssessmentState';
import { ActionDock, Button, StatusLine } from '../kit';
import { useNarrowScreen } from './useNarrowScreen';

export interface SkillSuggestionsProps {
  readonly run: RoleSkillAssessmentRun;
  readonly state: RoleSkillAssessmentUiState;
  readonly onToggle: (id: string, accepted: boolean, statement: string) => void;
  readonly onSave: () => void;
  readonly onSkip: () => void;
  readonly onRetry: () => void;
}

const isOn = (state: RoleSkillAssessmentUiState, id: string): boolean =>
  state.suggestionDrafts[id]?.accepted ?? false;

function SuggestionsFailed(props: {
  readonly busy: boolean;
  readonly onRetry: () => void;
  readonly onSkip: () => void;
}) {
  const narrow = useNarrowScreen();
  return (
    <section className={narrow ? 'skm-card skm-state' : 'lead'} aria-labelledby="sg-title">
      <h2 className={narrow ? undefined : 'lead-title is-long'} id="sg-title">
        {t('Не удалось собрать факты из ответов')}
      </h2>
      <div className={narrow ? 'skm-two' : 'actions'}>
        <Button
          variant={narrow ? 'default' : 'primary'}
          icon="repeat"
          busy={props.busy}
          onClick={props.onRetry}
        >
          {t('Повторить')}
        </Button>
        <Button variant={narrow ? 'quiet' : 'default'} onClick={props.onSkip}>
          {t('Перейти к кейсам')}
        </Button>
      </div>
    </section>
  );
}

type ActionsProps = Pick<SkillSuggestionsProps, 'onSave' | 'onSkip'> & {
  readonly busy: boolean;
  readonly count: number;
};

/** 390 — две кнопки в карточке (макет), шире — закреплённый блок действий формы. */
function SuggestionActions({ busy, count, onSave, onSkip }: ActionsProps) {
  const narrow = useNarrowScreen();
  const save = count > 0 ? t('Добавить в профиль · {count}', { count }) : t('Дальше без изменений');
  if (narrow)
    return (
      <div className="skm-two">
        <Button busy={busy} onClick={onSave}>
          {save}
        </Button>
        <Button variant="quiet" disabled={busy} onClick={onSkip}>
          {t('Пропустить')}
        </Button>
      </div>
    );
  return (
    <ActionDock
      kind="commit"
      secondary={
        <button className="row-act" type="button" disabled={busy} onClick={onSkip}>
          {t('Пропустить')}
        </button>
      }
      primary={
        <Button variant="primary" icon="check" busy={busy} onClick={onSave}>
          {save}
        </Button>
      }
    />
  );
}

/** После разговора о роли: факты из ответов, которые можно добавить в профиль. */
export function SkillSuggestions({
  run,
  state,
  onToggle,
  onSave,
  onSkip,
  onRetry,
}: SkillSuggestionsProps) {
  const narrow = useNarrowScreen();
  const failedModel = run.status === 'model_error' && run.modelError?.action === 'suggestions';
  const count = run.suggestions.filter((item) => isOn(state, item.id)).length;
  if (failedModel) return <SuggestionsFailed busy={state.busy} onRetry={onRetry} onSkip={onSkip} />;
  return (
    <section className={narrow ? 'skm-card skm-add' : 'lead'} aria-labelledby="sg-title">
      <h2 className={narrow ? undefined : 'lead-title is-long'} id="sg-title">
        {t('Что добавить в профиль')}
      </h2>
      <ul className="vt-opts" aria-label={t('Факты из ответов')}>
        {run.suggestions.map((item) => (
          <li key={item.id}>
            <label className="vt-opt">
              <input
                type="checkbox"
                checked={isOn(state, item.id)}
                onChange={(event) => onToggle(item.id, event.target.checked, item.statement)}
              />
              <span className="vt-opt-t">{item.statement}</span>
            </label>
          </li>
        ))}
      </ul>
      <SuggestionActions busy={state.busy} count={count} onSave={onSave} onSkip={onSkip} />
      {state.error ? (
        <StatusLine
          state="err"
          text={t('Не сохранилось. Отметки остались — попробуйте ещё раз.')}
        />
      ) : null}
    </section>
  );
}
