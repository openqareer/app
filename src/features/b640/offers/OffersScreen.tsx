import { t } from '../../../../shared/i18n/t';
import { useCallback, useState } from 'react';
import type { CurrencyRates } from '../../../../shared/currencyRates';
import { LiveConsultantRequest, useLiveConsultantPrice } from '../account/LiveConsultant';
import { Button, Icon, InfoTip, Link, StatusLine } from '../kit';
import { useAsync } from '../responses/data/useAsync';
import { buildNodePath } from '../routes';
import { useNarrowScreen } from '../career/useNarrowScreen';
import { useScreenChrome } from '../shell/ShellContext';
import { loadOffers, type OffersData } from './data/offersApi';
import { CurrencySwitch } from './CurrencySwitch';
import { MobileOffersLead } from './MobileOffersLead';
import { OfferDecision, OfferDecisions } from './OfferDecision';
import { useWideList } from '../vacancies/list/useWideList';
import {
  compareLine,
  conditionRows,
  leadTitle,
  payText,
  type CurrencyChoice,
  type OfferCard,
} from './model/offerModel';
import { LoadingState } from '../interview/LoadingState';
import { fallbackCurrency } from '../account/fallbackCurrency';

export const NEW_OFFER_ID = 'new';

function PayCell(props: {
  readonly card: OfferCard;
  readonly choice: CurrencyChoice;
  readonly rates: CurrencyRates | null;
}) {
  const pay = payText(props.card, props.choice, props.rates);
  return (
    <td data-col={props.card.company}>
      {pay.text}
      {pay.needsTax ? (
        <>
          <span className="of-dot">{' · '}</span>
          <Link
            className="row-act"
            to={buildNodePath('o06a', { offerId: props.card.applicationId })}
          >
            {t('Указать налог, пересчитаем на руки')}
          </Link>
        </>
      ) : null}
    </td>
  );
}

function DecisionRow({ cards }: { readonly cards: readonly OfferCard[] }) {
  return (
    <tr className="cmp-decide">
      <th scope="row">{t('Решение')}</th>
      {cards.map((card) => (
        <td key={card.applicationId} data-col={card.company}>
          <OfferDecision card={card} />
        </td>
      ))}
    </tr>
  );
}

function CompareTable(props: {
  readonly data: OffersData;
  readonly choice: CurrencyChoice;
  /** Макет g25d: при двух офферах решение — последняя строка сравнения. */
  readonly withDecision: boolean;
}) {
  const { cards, rates } = props.data;
  return (
    <table className={cards.length === 2 ? 'cmp two' : 'cmp'}>
      <thead>
        <tr>
          <th scope="col">
            <span className="vh">{t('Условие')}</span>
          </th>
          {cards.map((card) => (
            <th scope="col" key={card.applicationId}>
              {card.company}
              {card.title ? <small>{card.title}</small> : null}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr>
          <th scope="row">{t('Оклад на руки')}</th>
          {cards.map((card) => (
            <PayCell key={card.applicationId} card={card} choice={props.choice} rates={rates} />
          ))}
        </tr>
        {conditionRows(cards).map((row) => (
          <tr key={row.label}>
            <th scope="row">{row.label}</th>
            {row.cells.map((cell, index) => (
              <td key={cards[index].applicationId} data-col={cards[index].company}>
                {cell}
              </td>
            ))}
          </tr>
        ))}
        {props.withDecision ? <DecisionRow cards={cards} /> : null}
      </tbody>
    </table>
  );
}

const EMPTY_HINT = t('Оффер из отклика появится, когда вы отметите ответ работодателя.');
const EMPTY_HINT_WIDE =
  t('Оффер из отклика появится, когда вы отметите ответ работодателя. Другой оффер добавьте вручную или вставьте текст письма.');

function OffersEmpty() {
  const narrow = useNarrowScreen();
  return (
    <section className="lead col-wide of-empty" aria-labelledby="of-title">
      <div className="lead-head">
        <h2 className="lead-title is-long" id="of-title">
          {t('Офферов пока нет')}
        </h2>
        {narrow ? null : (
          <InfoTip
            label={t('Откуда берутся офферы')}
            text={t('Оффер из отклика появится сам, когда вы отметите ответ работодателя. Пришёл вне откликов — добавьте вручную или вставьте текст письма: поля заполним, вы проверите.')}
          />
        )}
      </div>
      <p className="of-hint">{narrow ? EMPTY_HINT : EMPTY_HINT_WIDE}</p>
      <div className="actions">
        <Link className="btn is-primary" to={buildNodePath('o06a', { offerId: NEW_OFFER_ID })}>
          {t('Добавить оффер')}
        </Link>
      </div>
    </section>
  );
}

function OffersLead({ data }: { readonly data: OffersData }) {
  const [choice, setChoice] = useState<CurrencyChoice>(fallbackCurrency);
  const desktop = useWideList();
  const live = useLiveConsultantPrice();
  const single = data.cards.length === 1;
  const inTable = desktop && data.cards.length === 2;
  return (
    <>
      <section className="lead col-wide of-lead" aria-labelledby="of-title">
        <h2 className="lead-title is-long" id="of-title">
          {leadTitle(data.cards, data.floor, data.rates)}
        </h2>
        {single ? null : (
          <p className="cmp-line num">{compareLine(data.cards, choice, data.rates)}</p>
        )}
        <div className="actions">
          <Link className="btn is-primary" to={buildNodePath('k01')}>
            <Icon name="chat" />
            {t('Подготовить встречное')}
          </Link>
        </div>
        <details className="more-n m-fold cmp-fold">
          <summary>
            <Icon name="down" />
            {t('Все 6 условий рядом')}
          </summary>
          <CurrencySwitch value={choice} rates={data.rates} onChange={setChoice} />
          <CompareTable data={data} choice={choice} withDecision={inTable} />
        </details>
      </section>
      {inTable ? null : (
        <div className="col-wide of-decide">
          <OfferDecisions cards={data.cards} />
        </div>
      )}
      <div className="col-wide cons-line">
        <div>
          <b>{t('Разобрать торг с живым консультантом')}</b>
          {live ? <span className="s num">{`${live.rate}\u00a0${live.unit}`}</span> : null}
        </div>
        <LiveConsultantRequest />
      </div>
    </>
  );
}

let savedFlash = false;

/** O6a отмечает сохранение перед переходом; O6 показывает строку один раз (состояние A o06c). */
export function flashOfferSaved(): void {
  savedFlash = true;
}

function takeSavedFlash(): boolean {
  const saved = savedFlash;
  savedFlash = false;
  return saved;
}

/** «Офферы» (O6): сравнение, решение по ближайшему сроку, торг; без офферов — O6b. */
export function OffersScreen() {
  const load = useCallback((signal: AbortSignal) => loadOffers(signal), []);
  const { state, reload } = useAsync(load, t('Офферы не загрузились.'));
  const [saved] = useState(takeSavedFlash);
  const empty = state.status === 'ready' && state.data.cards.length === 0;
  const narrow = useNarrowScreen();
  // Макеты: o06/o06a — плотные мобильные отступы, пустое «Офферов пока нет» (o06b) — обычные.
  useScreenChrome({ rootData: empty ? {} : { mtight: '1' } });
  return (
    <div className="page two" data-b640-node="o06" data-b640-section="offers">
      {saved ? (
        <div className="col-wide">
          <StatusLine state="ok" text={t('Условия сохранены')} />
        </div>
      ) : null}
      {state.status === 'ready' ? (
        state.data.cards.length === 0 ? (
          <OffersEmpty />
        ) : narrow ? (
          <MobileOffersLead data={state.data} />
        ) : (
          <OffersLead data={state.data} />
        )
      ) : state.status === 'error' ? (
        <StatusLine
          state="err"
          text={state.error}
          action={
            <Button size="sm" onClick={reload}>
              {t('Повторить')}
            </Button>
          }
        />
      ) : (
        <LoadingState card text={t('Загружаем офферы…')} />
      )}
    </div>
  );
}
