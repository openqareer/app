import { t } from '../../../../shared/i18n/t';
import { dayMonth } from '../../../../shared/i18n/dates';
import { rich } from '../../i18n/rich';
import { useId, useState, type ReactNode } from 'react';
import { Icon, Link, StatusLine } from '../kit';
import { B640_HOME_PATH, buildNodePath, type B640Node } from '../routes';
import { incomeIn } from '../../../../shared/moneyDisplayFormat';
import { useMoneyDisplay } from '../account/moneyDisplay';
import { getIncome } from '../profile/profileExtrasApi';
import { useScreenChrome, useShell } from '../shell/ShellContext';
import { BlockError, BlockSkeleton } from '../today/parts';
import { useLoad } from '../today/useLoad';
import { pageAttrs } from './careerPaths';
import { loadGrowth, saveGrowthGoal, type GrowthData, type GrowthGoalKind } from './growthApi';
import { GrowthGoalPick } from './GrowthGoalPick';
import { goalCopy, hasTargetRole, lastYear, stepTag } from './growthModel';
import { formatFork } from './professionPathModel';
import { skillCheckPath } from './skillCheckModel';

type Ready = Extract<GrowthData, { state: 'ready' }>;

const diaryPath = buildNodePath('d00');
const entryPath = (weekStart: string) =>
  `${buildNodePath('d00d')}?week=${encodeURIComponent(weekStart)}`;

function DiarySide({ results }: { readonly results: number }) {
  return (
    <section className="card cr-card" aria-labelledby="diary-title">
      <div className="cr-sec-h">
        <h2 id="diary-title">{t('Дневник за год')}</h2>
      </div>
      {results > 0 ? (
        <p className="cr-sum num">
          {t(
            '{count, plural, one {# запись о результатах из итогов недели.} few {# записи о результатах из итогов недели.} many {# записей о результатах из итогов недели.} other {# записи о результатах из итогов недели.}} Из них соберём аргументы, когда выберете цель.',
            { count: results },
          )}
        </p>
      ) : null}
      <div className="cr-form-act">
        <Link className="btn is-quiet" to={diaryPath}>
          {t('Открыть дневник')}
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
      <p className="cr-kicker">{t('Цель')}</p>
      <h2 className="cr-h-xl" id="goal-title">
        {t('Что для вас дальше в компании «{company}»?', { company: props.company })}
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
        <h2 id="steps-title">{t('Шаги к цели')}</h2>
        {data.steps.length > 0 ? (
          <span className="cr-sec-r num">
            {t('{done} из {total}', { done, total: data.steps.length })}
          </span>
        ) : null}
      </div>
      {data.steps.length === 0 ? (
        <p className="cr-sum">
          {t('Шагов к цели нет. Они берутся из плана на 90 дней и целей дневника.')}
        </p>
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
                      {t('Проверить навык')}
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
  ['promotion', t('Повышение')],
  ['raise', t('Прибавка')],
  ['other_role', t('Другая роль')],
  ['stay', t('Остаюсь')],
];

/** «Чего хотите через год»: смена цели одним нажатием, как в макете g10r. */
function GoalSeg(props: {
  readonly current: GrowthGoalKind;
  readonly targetRole: string | null;
  /** Рядом с подписью (в той же строке): вход к целевой роли. */
  readonly aside?: ReactNode;
  readonly onSaved: () => void;
}) {
  const [failed, setFailed] = useState(false);
  const choose = async (kind: GrowthGoalKind) => {
    setFailed(false);
    try {
      await saveGrowthGoal(kind, hasTargetRole(kind) ? props.targetRole : null);
      props.onSaved();
    } catch {
      setFailed(true);
    }
  };
  return (
    <div className="field">
      <div className="cr-lab-row">
        <span className="lab" id="goal-seg-lab">
          {t('Чего хотите через год')}
        </span>
        {props.aside}
      </div>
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
      {failed ? (
        <StatusLine state="err" text={t('Цель не сохранилась. Попробуйте ещё раз.')} />
      ) : null}
    </div>
  );
}

function chosenOn(chosenAt: string): string {
  return t('цель выбрана {day}', { day: dayMonth(new Date(chosenAt)) });
}

function WageBlock({ data }: { readonly data: Ready }) {
  const income = useLoad(loadIncome);
  const stored = income.state === 'ready' ? income.data : null;
  const money = useMoneyDisplay();
  const sub = [
    stored?.current
      ? t('Сейчас {amount}', {
          amount: incomeIn(stored.current, stored.currentCurrency ?? 'RUB', money),
        })
      : null,
    chosenOn(data.goal.chosenAt),
  ]
    .filter(Boolean)
    .join(' · ');
  return (
    <div className="cr-d-money">
      {data.wage?.state === 'ready' ? (
        <div className="cr-money num">{formatFork(data.wage.min, data.wage.max, money)}</div>
      ) : data.wage ? (
        <p className="cr-sum">
          {rich(
            t('Мало данных, вакансий с зарплатой <b>{count}</b>', { count: data.wage.sampleSize }),
            {
              b: (text) => <span className="num">{text}</span>,
            },
          )}
        </p>
      ) : null}
      <span className="cr-s num">{sub}</span>
    </div>
  );
}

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
      <label htmlFor={id}>{t('Кем хотите стать')}</label>
      <div className="cr-inline">
        <input
          id={id}
          className="input"
          value={draft}
          maxLength={120}
          placeholder={t('Например, Операционный директор')}
          onChange={(event) => setDraft(event.target.value)}
        />
        <button
          className="btn is-line"
          type="button"
          disabled={trimmed === (props.value ?? '')}
          onClick={() => void save()}
        >
          {t('Сохранить')}
        </button>
      </div>
      {failed ? (
        <StatusLine state="err" text={t('Роль не сохранилась. Попробуйте ещё раз.')} />
      ) : null}
    </div>
  );
}

function GoalActions({ talk }: { readonly talk: string | null }) {
  const { openConsultant } = useShell();
  return (
    <div className="cr-form-act">
      <Link className="btn is-primary is-lg" to={B640_HOME_PATH}>
        {t('Открыть план')}
      </Link>
      {talk ? (
        <button className="btn is-quiet" type="button" onClick={() => openConsultant()}>
          <Icon name="chat" />
          {talk}
        </button>
      ) : null}
    </div>
  );
}

/** S12: цель, деньги роли, смена цели и подготовка разговора (макет g10r). */
function GrowLead({ data, reload }: { readonly data: Ready; readonly reload: () => void }) {
  const [naming, setNaming] = useState(false);
  const canName = hasTargetRole(data.goal.kind);
  return (
    <section className="card cr-card cr-next" aria-labelledby="grow-title">
      <p className="cr-kicker">{t('Цель')}</p>
      <h2 className="cr-h-xl cr-grow-t" id="grow-title">
        {t('{role} в «{company}»', {
          role: data.goal.targetRole ?? data.title,
          company: data.company,
        })}
      </h2>
      <WageBlock data={data} />
      <GoalSeg
        current={data.goal.kind}
        targetRole={data.goal.targetRole}
        onSaved={reload}
        aside={
          canName && !naming ? (
            <button className="btn is-quiet" type="button" onClick={() => setNaming(true)}>
              {data.goal.targetRole ? t('Изменить роль') : t('Назвать роль')}
            </button>
          ) : null
        }
      />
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
      <GoalActions talk={goalCopy(data.goal.kind, data.company).action} />
    </section>
  );
}

function Arguments({ data }: { readonly data: Ready }) {
  const results = lastYear(data.arguments);
  return (
    <section className="card cr-card" aria-labelledby="arg-title">
      <div className="cr-sec-h">
        <h2 id="arg-title">{t('Ваши результаты за год')}</h2>
      </div>
      {results.length === 0 ? (
        <p className="cr-sum">{t('В дневнике пока нет записанных результатов.')}</p>
      ) : (
        <ul className="cr-lines cr-flush">
          {results.map((item) => (
            <li className="cr-row-line" key={item.id}>
              <div className="cr-grow">
                <b>{item.text}</b>
                <span className="cr-s">{item.source}</span>
              </div>
              <Link className="btn is-quiet cr-ib" to={entryPath(item.weekStart)}>
                <span className="cr-ib-t">{t('Открыть запись')}</span>
                <Icon name="right" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="cr-form-act">
        <Link className="btn is-quiet" to={diaryPath}>
          {t('Открыть дневник')}
        </Link>
      </div>
    </section>
  );
}

function NoWorkplace() {
  return (
    <section className="card cr-card cr-next" aria-labelledby="goal-title">
      <h2 className="cr-h-xl" id="goal-title">
        {t('Где вы работаете сейчас?')}
      </h2>
      <p className="cr-sum">{t('Цель роста ставится для нынешнего места работы из дневника.')}</p>
      <div className="cr-form-act">
        <Link className="btn is-primary is-lg" to={diaryPath}>
          {t('Открыть дневник')}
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
        <DiarySide results={data.diaryResults ?? 0} />
      </>
    );
  return (
    <>
      <GrowLead data={data} reload={reload} />
      <div className="cr-two">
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
        <BlockSkeleton label={t('Собираем шаги к цели')} rows={4} />
      </div>
    );
  if (load.state === 'error')
    return (
      <div className="page cr-page" {...pageAttrs(node)}>
        <BlockError text={t('Не удалось загрузить цель роста.')} onRetry={load.retry} />
      </div>
    );
  return (
    <div className="page cr-page" {...pageAttrs(node, stateOf(load.data))}>
      <GrowthBody data={load.data} reload={load.retry} />
    </div>
  );
}
