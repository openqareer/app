import type { ReactNode } from 'react';
import { Icon, Link } from '../kit';
import { buildNodePath } from '../routes';
import { useShell } from '../shell/ShellContext';
import { useLoad } from '../today/useLoad';
import { loadCurrentIncome, type GrowthData } from './growthApi';
import { GrowthGoalPick } from './GrowthGoalPick';
import { GOAL_SHORT_OPTIONS, goalCopy, goalLine } from './growthModel';

type Ready = Extract<GrowthData, { state: 'ready' }>;

/** Цель роста на 390 (макет career#rost): деньги, выбор на год и план. */
export function GrowthLeadMobile(props: {
  readonly data: Ready;
  /** Вилка нынешней должности с её названием: вилки роли-цели у сервера нет. */
  readonly wage: ReactNode;
  readonly onSaved: () => void;
}) {
  const { data } = props;
  const { openConsultant } = useShell();
  const income = useLoad(loadCurrentIncome);
  const copy = goalCopy(data.goal.kind, data.company);
  return (
    <section className="card cr-card cr-next cr-grow-lead" aria-labelledby="grow-title">
      <p className="cr-kicker">Цель</p>
      <h2 className="cr-h-xl" id="grow-title">
        {copy.title}
      </h2>
      {props.wage}
      <p className="cr-s num">
        {goalLine(data.goal.chosenAt, income.state === 'ready' ? income.data : null)}
      </p>
      <p className="cr-lab">Чего хотите через год</p>
      <GrowthGoalPick
        current={data.goal.kind}
        options={GOAL_SHORT_OPTIONS}
        label="Цель роста"
        onSaved={props.onSaved}
      />
      <div className="cr-form-act">
        <Link className="btn is-primary is-lg" to={buildNodePath('d01')}>
          Открыть план
        </Link>
        {copy.action ? (
          <button className="btn is-quiet" type="button" onClick={() => openConsultant()}>
            <Icon name="chat" />
            Подготовить разговор
          </button>
        ) : null}
      </div>
    </section>
  );
}
