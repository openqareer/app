import { t } from '../../../../shared/i18n/t';
import { useId, useState } from 'react';
import type { RoleSkillAssessmentRun } from '../../../../server/domain/roleSkillAssessment';
import { StatusLine } from '../kit';

type Facts = NonNullable<RoleSkillAssessmentRun['cases'][number]['profileFacts']>;

export interface SkillCaseFactsProps {
  readonly facts: Facts;
  readonly busy: boolean;
  readonly failed: boolean;
  /** Выбранные факты — в профиль; пустой список — «Пропустить». */
  readonly onSend: (factIds: readonly string[]) => void;
}

/** career-skills.html «Что добавить в профиль»: факты из ответа на кейс, отмечены заранее. */
export function SkillCaseFacts({ facts, busy, failed, onSend }: SkillCaseFactsProps) {
  const titleId = useId();
  const [off, setOff] = useState<ReadonlySet<string>>(() => new Set());
  const chosen = facts.items.filter((item) => !off.has(item.id));
  const toggle = (id: string, on: boolean) =>
    setOff((current) => {
      const next = new Set(current);
      if (on) next.delete(id);
      else next.add(id);
      return next;
    });
  return (
    <section className="cr-card sk-card sk-facts" aria-labelledby={titleId}>
      <div className="cr-sec-h">
        <h2 id={titleId}>{t('Что добавить в профиль')}</h2>
      </div>
      {facts.items.map((item) => (
        <label className="cbx" key={item.id}>
          <input
            type="checkbox"
            checked={!off.has(item.id)}
            onChange={(event) => toggle(item.id, event.target.checked)}
          />
          <span>{item.statement}</span>
        </label>
      ))}
      {failed ? <StatusLine state="err" text={t('Не сохранилось. Попробуйте ещё раз.')} /> : null}
      <div className="cr-form-act sk-facts-act">
        <button
          className="btn is-line"
          type="button"
          disabled={busy || chosen.length === 0}
          onClick={() => onSend(chosen.map((item) => item.id))}
        >
          {t('Добавить в профиль · {count}', { count: chosen.length })}
        </button>
        <button className="btn is-quiet" type="button" disabled={busy} onClick={() => onSend([])}>
          {t('Пропустить')}
        </button>
      </div>
    </section>
  );
}
