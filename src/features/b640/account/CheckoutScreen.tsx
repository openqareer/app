import { t } from '../../../../shared/i18n/t';
import { rich } from '../../i18n/rich';
import { legalHref } from '../../site/legalHref';
import { Fragment, useState } from 'react';
import type { CandidateBillingPlanId, CandidateBillingSummary } from '../../shell/candidateBillingApi';
import {
  createCandidateCheckout,
  getCandidateCheckout,
  type CandidateCheckout,
} from '../../tariffs/tariffUpgradeApi';
import { CoachApiError } from '../../coach/apiClient';
import { Icon } from '../kit/Icon';
import { useToast } from '../kit/Toast';
import { buildNodePath, type B640Node } from '../routes';
import { Link } from '../shell/Link';
import { useScreenChrome, useShell } from '../shell/ShellContext';
import { checkoutLines, planPrice, safePaymentUrl, tierOf } from './billingModel';
import { forgetCheckout, paymentSettled, rememberCheckout, usePaymentWatch } from './paymentWatch';
import { ErrorLine } from './parts';
import { emailConfirmed } from './model';

export interface CheckoutScreenProps {
  readonly node: B640Node;
  readonly summary: CandidateBillingSummary;
  readonly planId: CandidateBillingPlanId;
  /** Оплата прошла: подписка перечитывается. */
  readonly onPaid: () => void;
  /** Сервер не выставил счёт на прежнюю цену: тариф читается заново. */
  readonly onPriceChanged: () => void;
}

type Problem = 'start' | 'check' | 'declined' | 'waiting' | 'price' | null;

const PROBLEM_TEXT: Readonly<Record<Exclude<Problem, 'declined' | null>, string>> = {
  start: t('Счёт не создался'),
  check: t('Проверить оплату не получилось'),
  waiting: t('Оплата ещё не пришла'),
  price: t('Цена изменилась. Проверьте новую и нажмите ещё раз.'),
};

/** Счёт только в той валюте, что на экране. */
const shownCheckout = (
  summary: CandidateBillingSummary,
  order: Parameters<typeof createCandidateCheckout>[0],
) => createCandidateCheckout({ ...order, shownCurrency: summary.priceCurrency });

/** Страница банка открыта в другой вкладке: здесь итог появляется сам. */
function useBankResult(checkout: CandidateCheckout | null, onSettled: (next: CandidateCheckout) => void) {
  const awaiting = checkout && !paymentSettled(checkout) && checkout.paymentUrl ? checkout.invoiceId : null;
  usePaymentWatch(awaiting, (next) => {
    if (!paymentSettled(next)) return;
    forgetCheckout();
    onSettled(next);
  });
}

const priceChanged = (error: unknown) =>
  error instanceof CoachApiError && error.code === 'billing_price_changed';

/**
 * Счёт на оплату. Создаётся только по нажатию «Перейти к оплате»; деньги списывает банк на
 * своей странице. Автопродление включается только отмеченным согласием на повторные списания.
 */
function useCheckout(
  { summary, planId, onPriceChanged }: CheckoutScreenProps,
  onPaid: (checkout: CandidateCheckout) => void,
) {
  // Ключ счёта живёт до отказа: отклонённый счёт повторяется уже с новым ключом.
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [checkout, setCheckout] = useState<CandidateCheckout | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem>(null);
  const [autoRenew, setAutoRenew] = useState(false);

  // Другой выбор — другой счёт: прежний ключ сервер принял бы за повтор с иными условиями.
  function chooseAutoRenew(next: boolean) {
    setAutoRenew(next);
    setCheckout(null);
    setProblem(null);
    setKey(crypto.randomUUID());
  }

  async function run(kind: 'start' | 'check', action: () => Promise<CandidateCheckout>) {
    setBusy(true);
    setProblem(null);
    try {
      const next = await action();
      setCheckout(next);
      if (kind === 'start' && !paymentSettled(next)) rememberCheckout(next.invoiceId);
      if (next.status === 'paid') onPaid(next);
      else if (next.status === 'failed') setProblem('declined');
      else if (kind === 'check') setProblem('waiting');
      if (next.status === 'failed') setKey(crypto.randomUUID());
    } catch (error) {
      setProblem(priceChanged(error) ? 'price' : kind);
      if (priceChanged(error)) onPriceChanged();
      if (kind === 'start') setKey(crypto.randomUUID());
    } finally {
      setBusy(false);
    }
  }
  useBankResult(checkout, (next) => {
    setCheckout(next);
    if (next.status === 'paid') return onPaid(next);
    setProblem('declined');
    setKey(crypto.randomUUID());
  });
  return {
    checkout,
    busy,
    problem,
    autoRenew,
    chooseAutoRenew,
    start: () => void run('start', () => shownCheckout(summary, { planId, autoRenew, idempotencyKey: key })),
    check: () => checkout && void run('check', () => getCandidateCheckout(checkout.invoiceId)),
  };
}

function Declined() {
  return (
    <div className="c12-alert" role="alert">
      <Icon name="warn" />
      <div>
        <p className="c12-alert-t">{t('Банк отклонил платёж')}</p>
        <p className="c12-alert-s">{t('Деньги не списаны.')}</p>
      </div>
    </div>
  );
}

interface ConsentProps {
  readonly flow: ReturnType<typeof useCheckout>;
  readonly price: string;
}

/** Согласие на повторные списания: по умолчанию снято; после выставления счёта выбор закреплён. */
function RenewalConsent({ flow, price }: ConsentProps) {
  const fixed = flow.checkout !== null && flow.checkout.status !== 'failed';
  return (
    <label className="pay-consent">
      <input
        type="checkbox"
        checked={flow.autoRenew}
        disabled={flow.busy || fixed}
        onChange={(event) => flow.chooseAutoRenew(event.currentTarget.checked)}
      />
      <span>
        {t(
          'Согласен на автоматическое списание {price} раз в месяц. Отключить можно в любой момент в разделе «Подписка и оплата».',
          { price },
        )}
      </span>
    </label>
  );
}

interface ActionsProps {
  readonly flow: ReturnType<typeof useCheckout>;
  readonly verified: boolean;
  readonly stayLabel: string;
}

/** Кнопки шага: сначала «Перейти к оплате», после счёта — страница банка и «Проверить оплату». */
function Actions({ flow, verified, stayLabel }: ActionsProps) {
  const paymentUrl = safePaymentUrl(flow.checkout?.paymentUrl ?? null);
  const stay = (
    <Link className="btn is-quiet" to={buildNodePath('t01')}>
      <Icon name="back" />
      {stayLabel}
    </Link>
  );
  if (!flow.checkout || flow.checkout.status === 'failed' || !paymentUrl) {
    return (
      <div className="actions">
        <button className="btn is-primary" type="button" disabled={!verified || flow.busy} aria-busy={flow.busy || undefined} onClick={flow.start}>
          <Icon name="out" />
          {t('Перейти к оплате')}
        </button>
        {stay}
      </div>
    );
  }
  return (
    <div className="actions">
      <a className="btn is-primary" href={paymentUrl} target="_blank" rel="noopener noreferrer">
        <Icon name="out" />
        {t('Открыть страницу оплаты')}
      </a>
      <button className="btn" type="button" disabled={flow.busy} aria-busy={flow.busy || undefined} onClick={flow.check}>
        {t('Проверить оплату')}
      </button>
      {stay}
    </div>
  );
}

function PaymentTerms() {
  return (
    <p className="pay-terms">
      {rich(t('Оплачивая, вы принимаете <a>пользовательское соглашение</a>'), {
        a: (text) => (
          <a href={legalHref('terms')} target="_blank" rel="noopener noreferrer">
            {text}
          </a>
        ),
      })}
    </p>
  );
}

/** T3b «Перейти к оплате»: тариф, сумма, период — и только затем счёт и страница банка. */
export function CheckoutScreen(props: CheckoutScreenProps) {
  const { node, summary, planId, onPaid } = props;
  const { session, navigate } = useShell();
  const toast = useToast();
  const name = tierOf(planId).name;
  useScreenChrome({ crumb: t('Переход к оплате') });
  const flow = useCheckout(props, () => {
    onPaid();
    toast.show({ text: t({ id: 'plan.activated', message: '{name} подключён' }, { name }) });
    navigate(buildNodePath('t03'));
  });
  const verified = emailConfirmed(session);
  const { problem } = flow;
  return (
    <div className="page" data-b640-node={node.code} data-b640-section={node.section} data-b640-view="checkout">
      <div className="col t3-col">
        <section className="lead" aria-labelledby="b640-pay-title">
          <h2 className="lead-title is-long" id="b640-pay-title">
            {t('Перейти к оплате {name}', { name })}
          </h2>
          <dl className="kv">
            {checkoutLines(summary, planId).map(([label, value]) => (
              <Fragment key={label}>
                <dt>{label}</dt>
                <dd className={label === t('Сумма') ? 'num' : undefined}>{value}</dd>
              </Fragment>
            ))}
          </dl>
          {summary.recurringApproved ? <RenewalConsent flow={flow} price={planPrice(summary, planId) ?? ''} /> : null}
          <PaymentTerms />
          {problem === 'declined' ? <Declined /> : null}
          {problem && problem !== 'declined' ? <ErrorLine text={PROBLEM_TEXT[problem]} /> : null}
          {verified ? null : (
            <p className="set-res is-err" role="alert">
              <span>{t('Сначала подтвердите почту')}</span>
              <Link className="btn is-sm" to={buildNodePath('n04')}>
                {t('Открыть')}
              </Link>
            </p>
          )}
          <Actions flow={flow} verified={verified} stayLabel={t('Остаться на {name}', { name: tierOf(summary.currentPlan).name })} />
        </section>
      </div>
    </div>
  );
}
