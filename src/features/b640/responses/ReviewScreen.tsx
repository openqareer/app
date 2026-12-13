import { useCallback, useState } from 'react';
import type {
  RejectionRecommendation,
  RejectionReview,
  RejectionReviewItem,
} from '../../../../shared/rejectionReview';
import { apiErrorMessage } from '../../coach/apiClient';
import { ActionDock, Button, InfoTip, Link, ResultLine, StatusLine, useIsMobile } from '../kit';
import { buildNodePath } from '../routes';
import { useShell } from '../shell/ShellContext';
import { getRejectionReview, saveReviewFeedback } from './data/rejectionReviewApi';
import { useAsync } from './data/useAsync';
import { pluralRu } from './model/responseRow';
import { recommendationText, resumePathOf, reviewTitle } from './model/reviewText';
import { ReviewLow } from './ReviewLow';
import { ReviewRejections } from './ReviewRejections';
import { MarkButtons, useStepMarks, type MarkStep } from './StepMarks';

const RESPONSE_FORMS = ['отклик', 'отклика', 'откликов'] as const;
const REJECTION_FORMS = ['отказ', 'отказа', 'отказов'] as const;

interface StepActionProps {
  readonly step: RejectionRecommendation;
  readonly rejections: readonly RejectionReviewItem[];
  readonly primary: boolean;
}

/** «Поправить резюме» — готовая правка у консультанта над «Резюме» отклика (k06); остальное — переход. */
function StepButton({ step, rejections, primary }: StepActionProps) {
  const { navigate, openConsultant } = useShell();
  const text = recommendationText(step);
  const { resumeFactId } = step;
  if (resumeFactId) {
    return (
      <Button
        variant={primary ? 'primary' : undefined}
        onClick={() => {
          const path = resumePathOf(step, rejections);
          openConsultant({ kind: 'dialog', resumeFactId, resumeReason: text.why });
          if (path) navigate(path);
        }}
      >
        {text.action}
      </Button>
    );
  }
  return (
    <Link className={primary ? 'btn is-primary' : 'btn'} to={buildNodePath(text.node)}>
      {text.action}
    </Link>
  );
}

interface OtherStepsProps {
  readonly steps: readonly RejectionRecommendation[];
  readonly rejections: readonly RejectionReviewItem[];
  readonly onMark: MarkStep;
}

function OtherSteps({ steps, rejections, onMark }: OtherStepsProps) {
  if (steps.length === 0) return null;
  return (
    <section className="rv-card" aria-labelledby="fn-alt">
      <h2 className="rv-card-h" id="fn-alt">
        Другие рекомендации
      </h2>
      <ol className="rv-recs" start={2}>
        {steps.map((step, index) => {
          const text = recommendationText(step);
          return (
            <li key={`${step.kind}-${step.requirement}`}>
              <span className="rv-n num" aria-hidden="true">
                {index + 2}
              </span>
              <div className="rv-t">
                <b>{text.title}</b>
                <span>{text.why}</span>
                <div className="rv-marks">
                  <StepButton step={step} rejections={rejections} primary={false} />
                  <MarkButtons step={step} onMark={onMark} />
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

type Vote =
  { readonly kind: 'idle' | 'busy' | 'done' } | { readonly kind: 'error'; readonly text: string };

/** «Разбор помог?»: ответ сохраняется, результат остаётся на месте. */
function Helped({ initial }: { readonly initial: boolean | null }) {
  const [helped, setHelped] = useState(initial);
  const [vote, setVote] = useState<Vote>({ kind: 'idle' });
  const [last, setLast] = useState(true);
  const busy = vote.kind === 'busy';

  function answer(value: boolean) {
    setLast(value);
    setVote({ kind: 'busy' });
    saveReviewFeedback(value)
      .then(() => {
        setHelped(value);
        setVote({ kind: 'done' });
      })
      .catch((reason: unknown) =>
        setVote({
          kind: 'error',
          text: apiErrorMessage(reason, 'Ответ не сохранился. Повторите.'),
        }),
      );
  }

  return (
    <section className="rv-card" aria-labelledby="fn-use">
      <h2 className="rv-card-h" id="fn-use">
        Разбор помог?
      </h2>
      <div className="rv-vote">
        <Button aria-pressed={helped === true} busy={busy} onClick={() => answer(true)}>
          Да
        </Button>
        <Button aria-pressed={helped === false} busy={busy} onClick={() => answer(false)}>
          Нет
        </Button>
      </div>
      {vote.kind === 'done' ? <ResultLine text="Спасибо, ответ записан" /> : null}
      {vote.kind === 'error' ? (
        <StatusLine
          state="err"
          text={vote.text}
          action={<Button onClick={() => answer(last)}>Повторить</Button>}
        />
      ) : null}
    </section>
  );
}

/**
 * Главное действие экрана. На 390 — закреплённая полоса над навигацией (она сама оставляет
 * место под собой); на 1440 и 1176 кнопка стоит в блоке, как в макете.
 */
interface LeadProps {
  readonly review: RejectionReview;
  readonly onMark: MarkStep;
}

function LeadAction({ review, onMark }: LeadProps) {
  const step = review.firstStep;
  const mobile = useIsMobile();
  // g22z «Отказов нет»: выводить нечего, спокойная кнопка в карточке, без закреплённой полосы.
  if (!step) {
    return (
      <Link className="btn rv-none-go" to={buildNodePath('s07')}>
        Посмотреть вакансии
      </Link>
    );
  }
  const link = <StepButton step={step} rejections={review.rejections} primary />;
  const marks = <MarkButtons step={step} onMark={onMark} />;
  if (!mobile) {
    return (
      <div className="rv-marks">
        {link}
        {marks}
      </div>
    );
  }
  return (
    <>
      <div className="rv-marks">{marks}</div>
      <ActionDock kind="auto" primary={link} />
    </>
  );
}

function ReviewLead({ review, onMark }: LeadProps) {
  const step = review.firstStep;
  const counts = `${review.sentCount} ${pluralRu(review.sentCount, RESPONSE_FORMS)}, ${review.rejectedCount} ${pluralRu(review.rejectedCount, REJECTION_FORMS)}.`;
  const basis = `Считаем отклики: ${review.sentCount} отправлено, ${review.rejectedCount} с отказом`;
  return (
    <section className="rv-card rv-lead" aria-labelledby="fn-title">
      <h2 className={step ? 'rv-title' : 'rv-card-h'} id="fn-title">
        {reviewTitle(review)}
      </h2>
      {step ? (
        <p className="rv-basis">
          {counts}
          <InfoTip label={basis} text={basis} />
          {` ${recommendationText(step).why}`}
        </p>
      ) : null}
      <LeadAction review={review} onMark={onMark} />
    </section>
  );
}

function Review({ review: loaded }: { readonly review: RejectionReview }) {
  const { shown: review, mark } = useStepMarks(loaded);
  if (review.state === 'low_data') return <ReviewLow review={review} />;
  return (
    <div className="page rv-two is-ready" data-b640-node="o07" data-b640-section="responses">
      <div className="rv-stack">
        <ReviewLead review={review} onMark={mark} />
        <ReviewRejections items={review.rejections} total={review.rejectedCount} />
      </div>
      <div className="rv-stack">
        <OtherSteps steps={review.recommendations} rejections={review.rejections} onMark={mark} />
        {review.firstStep ? <Helped initial={review.helped} /> : null}
      </div>
    </div>
  );
}

/** «Разбор отказов» (O7) и «мало данных» (O7c): данные — механика разбора B679. */
export function ReviewScreen() {
  const load = useCallback((signal: AbortSignal) => getRejectionReview(signal), []);
  const { state, reload } = useAsync(load, 'Разбор не загрузился.');
  if (state.data) return <Review review={state.data} />;
  return (
    <div className="page two" data-b640-node="o07" data-b640-section="responses">
      {state.status === 'error' ? (
        <StatusLine
          state="err"
          text={state.error}
          action={
            <Button onClick={reload}>
              Повторить
            </Button>
          }
        />
      ) : (
        <p className="ls-state" role="status">
          Загружаем разбор…
        </p>
      )}
    </div>
  );
}
