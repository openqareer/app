import { t } from '../../../../shared/i18n/t';
import { incomeIn, type MoneyDisplay } from '../../../../shared/moneyDisplayFormat';
import { useState } from 'react';
import { StatusLine } from '../kit';
import type { RoleRow } from './rolesModel';
import { saveLowerIncome, type LowerIncomeAnswer, type ProfessionWage } from './professionPathApi';
import { formatFork, incomeShift, shiftPhrase } from './professionPathModel';

const ANSWERS: ReadonlyArray<readonly [LowerIncomeAnswer, string]> = [
  ['yes', t('Да')],
  ['no', t('Нет')],
  ['depends', t('Зависит')],
];

export function LowerIncomeAsk(props: {
  readonly question: string;
  readonly initial: LowerIncomeAnswer | null;
}) {
  const [answer, setAnswer] = useState(props.initial);
  const [failed, setFailed] = useState(false);
  const choose = async (next: LowerIncomeAnswer) => {
    const before = answer;
    setAnswer(next);
    setFailed(false);
    try {
      setAnswer(await saveLowerIncome(next));
    } catch {
      setAnswer(before);
      setFailed(true);
    }
  };
  return (
    <fieldset className="optin s11-ask">
      <legend>{props.question}</legend>
      <div className="chips" role="group" aria-label={t('Ответ')}>
        {ANSWERS.map(([value, label]) => (
          <button
            className="chip"
            type="button"
            key={value}
            aria-pressed={answer === value}
            onClick={() => void choose(value)}
          >
            {label}
          </button>
        ))}
      </div>
      {failed ? (
        <StatusLine state="err" text={t('Ответ не сохранился. Попробуйте ещё раз.')} />
      ) : null}
    </fieldset>
  );
}

function Line(props: { readonly title: string; readonly note?: string; readonly value: string }) {
  return (
    <div className="cr-row-line">
      <div className="cr-grow">
        <b>{props.title}</b>
        {props.note ? <span className="cr-s">{props.note}</span> : null}
      </div>
      <span className="num">{props.value}</span>
    </div>
  );
}

function Comparison(props: {
  readonly wage: Extract<ProfessionWage, { state: 'ready' }>;
  readonly current: number;
  readonly currentText?: string | undefined;
  readonly money?: MoneyDisplay | undefined;
  readonly answer: LowerIncomeAnswer | null;
  readonly bridge: RoleRow | null;
  readonly target: string;
}) {
  const { wage, current, bridge } = props;
  const shift = incomeShift(wage.min, wage.max, current);
  const bridgeWage =
    bridge?.wageMin && bridge.wageMax ? { min: bridge.wageMin, max: bridge.wageMax } : null;
  // Вопрос о временном снижении — и когда вилка ниже, и когда по пути к ней промежуточная роль платит меньше.
  const lowest = Math.min(wage.min, bridgeWage?.min ?? wage.min);
  const dip = lowest < current ? Math.round(((current - lowest) / current) * 100) : 0;
  const range = shift.kind === 'lower' ? `${shift.from}–${shift.to}` : `${dip}`;
  return (
    <>
      <div className="cr-lines cr-flush">
        <Line
          title={t('Сейчас')}
          value={props.currentText ?? incomeIn(current, 'RUB', props.money ?? { currency: 'RUB' })}
        />
        {bridge && bridgeWage ? (
          <Line
            title={t('Промежуточная роль')}
            note={shiftPhrase(bridgeWage.min, bridgeWage.max, current)}
            value={bridge.wage ?? ''}
          />
        ) : null}
        <Line
          title={props.target}
          note={shiftPhrase(wage.min, wage.max, current)}
          value={formatFork(wage.min, wage.max, props.money)}
        />
      </div>
      {shift.kind === 'lower' || dip > 0 ? (
        <LowerIncomeAsk
          question={t('Готовы на время перехода к доходу на {range} % ниже?', { range })}
          initial={props.answer}
        />
      ) : null}
    </>
  );
}

/** «Доход при переходе»: вилка профессии; сравнение — только если доход указан в профиле. */
export function ProfessionMoney(props: {
  readonly wage: ProfessionWage;
  readonly current: number | null;
  readonly currentText?: string | undefined;
  readonly money?: MoneyDisplay | undefined;
  readonly answer: LowerIncomeAnswer | null;
  readonly bridge: RoleRow | null;
  readonly target: string;
}) {
  const { wage } = props;
  return (
    <section className="card cr-card" aria-labelledby="money-title">
      <div className="cr-sec-h">
        <h2 id="money-title">{t('Доход при переходе')}</h2>
      </div>
      {wage.state === 'ready' ? (
        props.current ? (
          <Comparison
            wage={wage}
            current={props.current}
            currentText={props.currentText}
            money={props.money}
            answer={props.answer}
            bridge={props.bridge}
            target={props.target}
          />
        ) : (
          <p className="cr-money s11-metric num">{formatFork(wage.min, wage.max, props.money)}</p>
        )
      ) : (
        <p className="cr-sum">
          {t('Мало данных: вакансий с зарплатой {count}', { count: wage.sampleSize })}
        </p>
      )}
    </section>
  );
}
