import { interfaceLocale, t } from '../../../../shared/i18n/t';
import { Button } from '../kit';
import { SkillAnswerField } from './SkillAnswerField';
import { EvaluatingCard, FailedCard, LaterMenu, ProgressHead } from './SkillMobileParts';
import type { QuestionPosition } from './skillCheckModel';

export const EVAL_ERROR = t('Оценка не получилась');

export interface SkillQuestionProps {
  readonly position: QuestionPosition;
  readonly title: string;
  /** По чему оценивается ответ кейса; у вопросов о роли пунктов нет. */
  readonly criteria?: readonly string[];
  readonly answer: string;
  readonly busy: boolean;
  /** Сбой оценки или сохранения: строка на месте, ответ остаётся в поле. */
  readonly failed: boolean;
  readonly onChange: (answer: string) => void;
  readonly onSubmit: () => void;
  readonly onRetry: () => void;
  readonly onLater: () => void;
}

/** По чему оценивается ответ кейса: строчными, как в макете. */
function Points({ items }: { readonly items: readonly string[] }) {
  return (
    <div className="skm-pts">
      <p>
        {items.length === 3 ? t('Оценим ответ по трём пунктам:') : t('Оценим ответ по пунктам:')}
      </p>
      <ul>
        {items.map((item) => (
          <li key={item}>{item.toLocaleLowerCase(interfaceLocale())}</li>
        ))}
      </ul>
    </div>
  );
}

/** Вопрос проверки на 390: разговор о роли и кейсы выглядят одинаково. */
export function SkillQuestion(props: SkillQuestionProps) {
  const { position, criteria, answer, busy } = props;
  return (
    <section className="skm-q" aria-labelledby="q-title">
      <ProgressHead position={position} />
      <h2 className="skm-ttl" id="q-title">
        {props.title}
      </h2>
      {criteria?.length ? <Points items={criteria} /> : null}
      <SkillAnswerField value={answer} onChange={props.onChange} disabled={busy} />
      {busy && criteria?.length ? <EvaluatingCard /> : null}
      {props.failed ? <FailedCard busy={busy} onRetry={props.onRetry} /> : null}
      <div className="skm-dock">
        <Button variant="primary" busy={busy} disabled={!answer.trim()} onClick={props.onSubmit}>
          {t('Проверить ответ')}
        </Button>
      </div>
      <LaterMenu title={position.label} onLater={props.onLater} />
    </section>
  );
}
