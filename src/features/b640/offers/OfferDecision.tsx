import { t } from '../../../../shared/i18n/t';
import { useId, useState } from 'react';
import type { B640OfferDecision } from '../../../../shared/b640Offers';
import { Button, Icon, Link, StatusLine, type IconName } from '../kit';
import { putOfferDecision } from './data/offersApi';
import type { OfferCard } from './model/offerModel';

type Choice = B640OfferDecision | 'thinking';

const OPTIONS: readonly {
  readonly value: Choice;
  readonly label: string;
  readonly icon: IconName;
}[] = [
  { value: 'accepted', label: t({ id: 'offer.accepted', message: 'Принимаю' }), icon: 'check' },
  { value: 'thinking', label: t('Думаю'), icon: 'clock' },
  { value: 'declined', label: t('Отказываюсь'), icon: 'close' },
];

/** Переход в статус «Работаю» (S02 с предложенным статусом): статус меняет сам кандидат. */
export const WORKING_STATUS_PATH = '/app/profile/status?status=working';

type Outcome =
  | { readonly kind: 'idle' }
  | { readonly kind: 'saved'; readonly proposeWorking: boolean }
  | { readonly kind: 'error'; readonly retry: Choice };

function toApi(choice: Choice): B640OfferDecision | null {
  return choice === 'thinking' ? null : choice;
}

function OutcomeLine(props: {
  readonly outcome: Outcome;
  readonly onRetry: (choice: Choice) => void;
}) {
  const { outcome } = props;
  if (outcome.kind === 'error') {
    return (
      <StatusLine
        state="err"
        text={t('Решение не записалось')}
        action={
          <Button size="sm" onClick={() => props.onRetry(outcome.retry)}>
            {t('Повторить')}
          </Button>
        }
      />
    );
  }
  if (outcome.kind !== 'saved') return null;
  return (
    <StatusLine
      state="ok"
      text={t('Решение записано')}
      action={
        outcome.proposeWorking ? (
          <Link className="row-act" to={WORKING_STATUS_PATH}>
            {t('Перейти в «Работаю»')}
          </Link>
        ) : undefined
      }
    />
  );
}

/** «Решение по офферу»: принимаю, думаю, отказываюсь — записывается сразу, ошибка на месте. */
export function OfferDecision({ card }: { readonly card: OfferCard }) {
  const name = useId();
  // Макет g25: пока решения нет, ни один сегмент не выбран.
  const [choice, setChoice] = useState<Choice | null>(card.view.decision);
  const [outcome, setOutcome] = useState<Outcome>({ kind: 'idle' });
  const [busy, setBusy] = useState(false);

  async function decide(next: Choice) {
    const previous = choice;
    setChoice(next);
    setBusy(true);
    try {
      const result = await putOfferDecision(card.applicationId, toApi(next));
      setOutcome(
        next === 'thinking'
          ? { kind: 'idle' }
          : { kind: 'saved', proposeWorking: result.proposeStatus === 'working' },
      );
    } catch {
      setChoice(previous);
      setOutcome({ kind: 'error', retry: next });
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <fieldset className="decide" disabled={busy} aria-busy={busy || undefined}>
        <legend>
          <h2>{t('Решение по офферу: {company}', { company: card.company })}</h2>
        </legend>
        <div className="seg-ctl">
          {OPTIONS.map((option) => (
            <label key={option.value}>
              <input
                type="radio"
                name={name}
                checked={choice === option.value}
                onChange={() => void decide(option.value)}
              />
              <span>
                <Icon name={option.icon} />
                {option.label}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <OutcomeLine outcome={outcome} onRetry={(retry) => void decide(retry)} />
    </>
  );
}

/** Решение у каждого оффера своё (макет g25: «Два оффера»); состояние каждой группы отдельное. */
export function OfferDecisions({ cards }: { readonly cards: readonly OfferCard[] }) {
  if (cards.length === 1) return <OfferDecision card={cards[0]} />;
  return (
    <div className="decide-set">
      {cards.map((card) => (
        <div className="decide-col" key={card.applicationId}>
          <OfferDecision card={card} />
        </div>
      ))}
    </div>
  );
}
