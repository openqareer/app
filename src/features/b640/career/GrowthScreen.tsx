<<<<<<< HEAD
import { useId, useState } from 'react';
=======
import { useState } from 'react';
>>>>>>> origin/main
import { Icon, Link, StatusLine } from '../kit';
import { B640_HOME_PATH, buildNodePath, type B640Node } from '../routes';
import { getIncome } from '../profile/profileExtrasApi';
import { useScreenChrome, useShell } from '../shell/ShellContext';
import { BlockError, BlockSkeleton } from '../today/parts';
import { useLoad } from '../today/useLoad';
import { pageAttrs } from './careerPaths';
import { loadGrowth, saveGrowthGoal, type GrowthData, type GrowthGoalKind } from './growthApi';
import { GrowthGoalPick } from './GrowthGoalPick';
<<<<<<< HEAD
import { goalCopy, hasTargetRole, stepTag } from './growthModel';
=======
import { goalCopy, stepTag } from './growthModel';
>>>>>>> origin/main
import { formatFork } from './professionPathModel';
import { skillCheckPath } from './skillCheckModel';

type Ready = Extract<GrowthData, { state: 'ready' }>;

const diaryPath = buildNodePath('d00');
const entryPath = (weekStart: string) =>
  `${buildNodePath('d00d')}?week=${encodeURIComponent(weekStart)}`;

function DiarySide() {
  return (
    <section className="card cr-card" aria-labelledby="diary-title">
      <div className="cr-sec-h">
        <h2 id="diary-title">Дневник за год</h2>
      </div>
      <div className="cr-form-act">
        <Link className="btn is-quiet" to={diaryPath}>
          Открыть дневник
        </Link>
      </div>
    </section>
  );
}

function GoalLead(props: {
  readonly company: string;
  readonly title: string;
  readonly onSaved: () => void;
}) {
  return (
    <section className="card cr-card cr-next" aria-labelledby="goal-title">
      <p className="cr-kicker">Цель</p>
      <h2 className="cr-h-xl" id="goal-title">
        Что для вас дальше в компании «{props.company}»?
      </h2>
      <p className="cr-sum">{props.title}</p>
      <GrowthGoalPick current={null} onSaved={props.onSaved} />
    </section>
  );
}

function Steps({ data }: { readonly data: Ready }) {
  const done = data.steps.filter((step) => step.state === 'done').length;
  return (
    <section className="card cr-card" aria-labelledby="steps-title">
      <div className="cr-sec-h">
        <h2 id="steps-title">Шаги к цели</h2>
        {data.steps.length > 0 ? (
          <span className="cr-sec-r num">
            {done} из {data.steps.length}
          </span>
        ) : null}
      </div>
      {data.steps.length === 0 ? (
        <p className="cr-sum">Шагов к цели пока нет: их берём из плана 90 дней и целей дневника.</p>
      ) : (
        <ol className="steps cr-steps">
          {data.steps.map((step, index) => {
            const tag = stepTag(step.state);
            const last = index === data.steps.length - 1 && step.state !== 'done';
            return (
              <li className={tag.cls} key={`${step.title}-${step.source}`}>
                <div className="cr-grow">
                  <b className="step-title">{step.title}</b>
                  <span className="cr-s step-sub">{step.sub}</span>
                  {last ? (
                    <Link
                      className="btn is-quiet step-a"
                      to={skillCheckPath(data.goal.targetRole ?? data.title)}
                    >
                      Проверить навык
                    </Link>
                  ) : null}
                </div>
                <span className={`tag cr-pill ${tag.tag}`}>{tag.text}</span>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}

const loadIncome = (signal: AbortSignal) => getIncome(signal).catch(() => null);

const SEG_LABELS: ReadonlyArray<readonly [GrowthGoalKind, string]> = [
  ['promotion', 'Повышение'],
  ['raise', 'Прибавка'],
  ['other_role', 'Другая роль'],
  ['stay', 'Остаюсь'],
];

/** «Чего хотите через год»: смена цели одним нажатием, как в макете g10r. */
<<<<<<< HEAD
function GoalSeg(props: {
  readonly current: GrowthGoalKind;
  readonly targetRole: string | null;
  readonly onSaved: () => void;
}) {
=======
function GoalSeg(props: { readonly current: GrowthGoalKind; readonly onSaved: () => void }) {
>>>>>>> origin/main
  const [failed, setFailed] = useState(false);
  const choose = async (kind: GrowthGoalKind) => {
    setFailed(false);
    try {
<<<<<<< HEAD
      await saveGrowthGoal(kind, hasTargetRole(kind) ? props.targetRole : null);
=======
      await saveGrowthGoal(kind);
>>>>>>> origin/main
      props.onSaved();
    } catch {
      setFailed(true);
    }
  };
  return (
    <div className="field">
      <span className="lab" id="goal-seg-lab">
        Чего хотите через год
      </span>
      <div className="cr-seg" role="radiogroup" aria-labelledby="goal-seg-lab">
        {SEG_LABELS.map(([kind, label]) => (
          <label key={kind}>
            <input
              type="radio"
              name="goal"
              checked={props.current === kind}
              onChange={() => void choose(kind)}
            />
            <span>{label}</span>
          </label>
        ))}
      </div>
      {failed ? <StatusLine state="err" text="Цель не сохранилась. Попробуйте ещё раз." /> : null}
    </div>
  );
}

function chosenOn(chosenAt: string): string {
  const day = new Date(chosenAt).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long' });
  return `цель выбрана ${day}`;
}

function WageBlock({ data }: { readonly data: Ready }) {
  const income = useLoad(loadIncome);
  const current = income.state === 'ready' ? income.data?.current : null;
  const sub = [
    current ? `Сейчас ${current.toLocaleString('ru-RU')} ₽` : null,
    chosenOn(data.goal.chosenAt),
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <div className="cr-d-money">
      {data.wage?.state === 'ready' ? (
        <div className="cr-money num">{formatFork(data.wage.min, data.wage.max)}</div>
      ) : data.wage ? (
        <p className="cr-sum">
          Мало данных, вакансий с зарплатой <span className="num">{data.wage.sampleSize}</span>
        </p>
      ) : null}
      <span className="cr-s num">{sub}</span>
    </div>
  );
}

<<<<<<< HEAD
/** «Кем хотите стать»: необязательная роль цели; с ней заголовок и деньги говорят о ней. */
function TargetRole(props: {
  readonly kind: GrowthGoalKind;
  readonly value: string | null;
  readonly onSaved: () => void;
}) {
  const id = useId();
  const [draft, setDraft] = useState(props.value ?? '');
  const [failed, setFailed] = useState(false);
  const trimmed = draft.trim();
  const save = async () => {
    setFailed(false);
    try {
      await saveGrowthGoal(props.kind, trimmed || null);
      props.onSaved();
    } catch {
      setFailed(true);
    }
  };
  return (
    <div className="field">
      <label htmlFor={id}>Кем хотите стать</label>
      <div className="cr-inline">
        <input
          id={id}
          className="input"
          value={draft}
          maxLength={120}
          placeholder="Например, Операционный директор"
          onChange={(event) => setDraft(event.target.value)}
        />
        <button
          className="btn is-line"
          type="button"
          disabled={trimmed === (props.value ?? '')}
          onClick={() => void save()}
        >
          Сохранить
        </button>
      </div>
      {failed ? <StatusLine state="err" text="Роль не сохранилась. Попробуйте ещё раз." /> : null}
    </div>
  );
}

=======
>>>>>>> origin/main
/** S12: цель, деньги роли, смена цели и подготовка разговора (макет g10r). */
function GrowLead({ data, reload }: { readonly data: Ready; readonly reload: () => void }) {
  const { openConsultant } = useShell();
  const copy = goalCopy(data.goal.kind, data.company);
  const [naming, setNaming] = useState(false);
  const canName = hasTargetRole(data.goal.kind);
  return (
    <section className="card cr-card cr-next" aria-labelledby="grow-title">
      <p className="cr-kicker">Цель</p>
<<<<<<< HEAD
      <h2 className="cr-h-xl cr-grow-t" id="grow-title">
        {data.goal.targetRole ?? data.title} в «{data.company}»
      </h2>
      <WageBlock data={data} />
      <GoalSeg current={data.goal.kind} targetRole={data.goal.targetRole} onSaved={reload} />
      {canName && naming ? (
        <TargetRole
          key={`${data.goal.kind}-${data.goal.chosenAt}`}
          kind={data.goal.kind}
          value={data.goal.targetRole}
          onSaved={() => {
            setNaming(false);
            reload();
          }}
        />
      ) : null}
=======
      <div className="cr-sec-h">
        <h2 className="cr-h-xl" id="grow-title">
          {data.title} в «{data.company}»
        </h2>
      </div>
      <WageBlock data={data} />
      <GoalSeg current={data.goal.kind} onSaved={reload} />
>>>>>>> origin/main
      <div className="cr-form-act">
        <Link className="btn is-primary is-lg" to={B640_HOME_PATH}>
          Открыть план
        </Link>
        {copy.action ? (
          <button className="btn is-quiet" type="button" onClick={() => openConsultant()}>
            <Icon name="chat" />
            {copy.action}
          </button>
        ) : null}
<<<<<<< HEAD
        {canName && !naming ? (
          <button className="btn is-quiet" type="button" onClick={() => setNaming(true)}>
            {data.goal.targetRole ? 'Изменить роль' : 'Назвать роль'}
          </button>
        ) : null}
=======
>>>>>>> origin/main
      </div>
    </section>
  );
}

function Arguments({ data }: { readonly data: Ready }) {
  return (
    <section className="card cr-card" aria-labelledby="arg-title">
      <div className="cr-sec-h">
        <h2 id="arg-title">Ваши результаты за год</h2>
      </div>
      {data.arguments.length === 0 ? (
        <p className="cr-sum">В дневнике пока нет записанных результатов.</p>
      ) : (
        <ul className="cr-lines cr-flush">
          {data.arguments.map((item) => (
            <li className="cr-row-line" key={item.id}>
              <div className="cr-grow">
                <b>{item.text}</b>
                <span className="cr-s">{item.source}</span>
              </div>
              <Link className="btn is-quiet" to={entryPath(item.weekStart)}>
                Открыть запись
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="cr-form-act">
        <Link className="btn is-quiet" to={diaryPath}>
          Открыть дневник
        </Link>
      </div>
    </section>
  );
}

function NoWorkplace() {
  return (
    <section className="card cr-card cr-next" aria-labelledby="goal-title">
      <h2 className="cr-h-xl" id="goal-title">
        Где вы работаете сейчас?
      </h2>
      <p className="cr-sum">Цель роста ставится для нынешнего места работы из дневника.</p>
      <div className="cr-form-act">
        <Link className="btn is-primary is-lg" to={diaryPath}>
          Открыть дневник
        </Link>
      </div>
    </section>
  );
}

function GrowthBody({ data, reload }: { readonly data: GrowthData; readonly reload: () => void }) {
  if (data.state === 'no_workplace') return <NoWorkplace />;
  if (data.state === 'no_goal')
    return (
      <>
        <GoalLead company={data.company} title={data.title} onSaved={reload} />
        <DiarySide />
      </>
    );
  return (
    <>
      <GrowLead data={data} reload={reload} />
<<<<<<< HEAD
      <div className="cr-two">
=======
      <div className="cr-two cr-top">
>>>>>>> origin/main
        <Steps data={data} />
        <Arguments data={data} />
      </div>
    </>
  );
}

const stateOf = (data: GrowthData): string => (data.state === 'ready' ? 's12' : 's12a');

/** S12 «Карьера» при «Работаю»: цель роста в нынешней компании (s12a — цель не задана). */
export function GrowthScreen({ node }: { readonly node: B640Node }) {
  const load = useLoad(loadGrowth);
  // Плотные отступы 390 — только у s12; в макете s12a их нет.
  const ready = load.state === 'ready' && load.data.state === 'ready';
  useScreenChrome(ready ? { rootData: { mtight: '1' } } : {});
  if (load.state === 'loading')
    return (
      <div className="page cr-page" {...pageAttrs(node)}>
        <BlockSkeleton label="Собираем шаги к цели" rows={4} />
      </div>
    );
  if (load.state === 'error')
    return (
      <div className="page cr-page" {...pageAttrs(node)}>
        <BlockError text="Не удалось загрузить цель роста." onRetry={load.retry} />
      </div>
    );
  return (
    <div className="page cr-page" {...pageAttrs(node, stateOf(load.data))}>
      <GrowthBody data={load.data} reload={load.retry} />
    </div>
  );
}
