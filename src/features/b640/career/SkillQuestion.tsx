import { ActionDock, Button, StatusLine } from '../kit';
import { SkillAnswerField } from './SkillAnswerField';
import type { QuestionPosition } from './skillCheckModel';

export const EVAL_ERROR = 'Оценка не получилась';

export interface SkillQuestionProps {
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

/** «Оценим ответ по трём пунктам»: по чему оценивается ответ кейса (макет career-skills, 390). */
function Criteria({ items }: { readonly items?: readonly string[] }) {
  if (!items?.length) return null;
  return (
    <>
      <p className="sk-m-sub">Оценим ответ по {items.length === 3 ? 'трём пунктам' : 'пунктам'}:</p>
      <ul className="sk-m-pts">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </>
  );
}

function Progress({ position }: { readonly position: QuestionPosition }) {
  const label = `Вопрос ${position.number} из ${position.total}`;
  return (
    <>
      <div className="sk-m-prog">
        <span>{position.label}</span>
        <span className="num">{label}</span>
      </div>
      <div
        className="sk-m-bar"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={position.total}
        aria-valuenow={position.number}
        aria-label={label}
      >
        {/* Доли вместо ширины: атрибут style в кабинете запрещён. */}
        {Array.from({ length: position.total }, (_, index) => (
          <span key={index} data-done={index < position.number || undefined} />
        ))}
      </div>
    </>
  );
}

/** Вопрос проверки на 390: прогресс, вопрос, пункты оценки, поле с диктовкой, «Проверить ответ» внизу. */
export function SkillQuestion(props: SkillQuestionProps & { readonly position: QuestionPosition }) {
  const { title, answer, busy, failed, position } = props;
  const retry = (
    <span className="st-act">
      <Button size="sm" icon="repeat" busy={busy} onClick={props.onRetry}>
        Повторить
      </Button>
    </span>
  );
  return (
    <>
      <section className="sk-m-form" aria-labelledby="q-title">
        <Progress position={position} />
        <h2 className="sk-m-ttl" id="q-title">
          {title}
        </h2>
        <Criteria items={props.criteria} />
        <SkillAnswerField mobile value={answer} onChange={props.onChange} disabled={busy} />
        {busy && props.criteria?.length ? <StatusLine state="wait" text="Оцениваем ответ" /> : null}
        {failed ? <StatusLine state="err" text={EVAL_ERROR} action={retry} /> : null}
      </section>
      <ActionDock
        kind="commit"
        primary={
          <Button variant="primary" busy={busy} disabled={!answer.trim()} onClick={props.onSubmit}>
            Проверить ответ
          </Button>
        }
      />
    </>
  );
}
