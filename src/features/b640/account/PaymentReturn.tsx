import { Icon } from '../kit/Icon';
import { Link } from '../shell/Link';
import { payUrl, tierOf } from './billingModel';
import { useReturnedPayment } from './paymentWatch';

/** Итог после возврата со страницы банка: тариф подключён либо платёж не прошёл и его можно повторить. */
export function PaymentReturn({ search, onPaid }: { readonly search: string; readonly onPaid: () => void }) {
  const { target, checkout } = useReturnedPayment(search, onPaid);
  if (!target || !checkout) return null;
  if (checkout.status === 'paid') {
    return (
      <p className="set-res" role="status">
        <span>{tierOf(checkout.planId).name} подключён</span>
      </p>
    );
  }
  const failed = target.declined || checkout.status === 'failed';
  return (
    <div className="c12-alert" role="alert">
      <Icon name="warn" />
      <div>
        <p className="c12-alert-t">{failed ? 'Платёж не прошёл' : 'Оплата ещё не пришла'}</p>
        <p className="c12-alert-s">
          <Link className="btn is-sm" to={payUrl(checkout.planId)}>
            Повторить
          </Link>
        </p>
      </div>
    </div>
  );
}
