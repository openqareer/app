import { t } from '../../../../shared/i18n/t';
import { incomeIn } from '../../../../shared/moneyDisplayFormat';
import type { ProfessionData, ProfessionPath } from './professionPathApi';
import { formatFork, shiftPhrase } from './professionPathModel';
import { LowerIncomeAsk } from './ProfessionMoney';
import type { RoleRow } from './rolesModel';

type Ready = Extract<ProfessionPath, { state: 'ready' }>;

interface Line {
  readonly name: string;
  readonly min: number;
  readonly max: number;
}

/** Промежуточная роль и новая профессия — только с известной вилкой. */
function lines(path: Ready, bridge: RoleRow | null): readonly Line[] {
  const step =
    bridge?.wageMin && bridge.wageMax
      ? [{ name: t('Промежуточная роль'), min: bridge.wageMin, max: bridge.wageMax }]
      : [];
  const goal =
    path.wage?.state === 'ready'
      ? [{ name: path.target, min: path.wage.min, max: path.wage.max }]
      : [];
  return [...step, ...goal];
}

function NowRow({ text }: { readonly text: string }) {
  return (
    <li className="cr-row-line">
      <div className="cr-grow">
        <b>{t('Сейчас')}</b>
      </div>
      <span className="num">{text}</span>
    </li>
  );
}

/** «Доход при переходе» на 390 (макет career#smena): сейчас, промежуточная роль, новая роль. */
export function ProfessionIncomeMobile(props: {
  readonly path: Ready;
  readonly data: ProfessionData;
  readonly bridge: RoleRow | null;
}) {
  const current = props.data.currentIncome;
  const money = props.data.money ?? { currency: 'RUB' };
  const rows = lines(props.path, props.bridge);
  const thin = props.path.wage?.state === 'thin' ? props.path.wage.sampleSize : null;
  if (rows.length === 0 && thin === null) return null;
  const first = rows[0];
  // Макет career#smena: вопрос о нижней границе вилки (240 → 220–280 даёт «на 8 % ниже»).
  const lower =
    current && first && first.min < current
      ? Math.round(((current - first.min) / current) * 100)
      : 0;
  return (
    <section className="card cr-card cr-inc" aria-labelledby="pm-inc">
      <div className="cr-sec-h">
        <h2 id="pm-inc">{t('Доход при переходе')}</h2>
      </div>
      <ul className="cr-lines">
        {current ? (
          <NowRow text={props.data.currentIncomeText ?? incomeIn(current, 'RUB', money)} />
        ) : null}
        {rows.map((row) => (
          <li className="cr-row-line" key={row.name}>
            <div className="cr-grow">
              <b>{row.name}</b>
              {current ? (
                <span className="cr-s">{shiftPhrase(row.min, row.max, current)}</span>
              ) : null}
            </div>
            <span className="num">{formatFork(row.min, row.max, money)}</span>
          </li>
        ))}
      </ul>
      {thin === null ? null : (
        <p className="cr-sum">{t('Мало данных: вакансий с зарплатой {count}', { count: thin })}</p>
      )}
      {lower > 0 ? (
        <LowerIncomeAsk
          question={t('Готовы на время перехода к доходу на {range} % ниже?', { range: lower })}
          initial={props.path.lowerIncome}
        />
      ) : null}
    </section>
  );
}
