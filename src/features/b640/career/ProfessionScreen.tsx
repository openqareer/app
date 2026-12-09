import { InfoTip, Link } from '../kit';
import { buildNodePath, type B640Node } from '../routes';
import { useShell } from '../shell/ShellContext';
import { BlockError, BlockSkeleton } from '../today/parts';
import { useLoad } from '../today/useLoad';
import { pageAttrs } from './careerPaths';
import { ProfessionMobile } from './ProfessionMobile';
import { ProfessionResponses } from './ProfessionResponses';
import { useNarrowScreen } from './useNarrowScreen';
import { ProfessionMoney } from './ProfessionMoney';
import { loadProfession, type ProfessionData, type ProfessionPath } from './professionPathApi';
import { bridgeRole, professionTexts, requirementsMeta } from './professionPathModel';
import { skillCheckPath } from './skillCheckModel';

type Ready = Extract<ProfessionPath, { state: 'ready' }>;

const choosePath = `${buildNodePath('s02')}?status=changing_profession`;
function Step(props: {
  readonly cls: string;
  readonly title: React.ReactNode;
  readonly tip: string;
  readonly children?: React.ReactNode;
}) {
  return (
    <li className={`step cr-row-line ${props.cls}`.trim()}>
      <div className="cr-grow">
        <b className="step-title">
          {props.title}
          <InfoTip label="Как посчитано" text={props.tip} />
        </b>
      </div>
      {props.children}
    </li>
  );
}

function BridgeStep({ title, vacancies }: { readonly title: string; readonly vacancies: number }) {
  return (
    <Step
      cls=""
      title={
        <>
          Вакансии в промежуточной роли · <span className="num">{vacancies}</span>
        </>
      }
      tip={`${title}. Здесь ваш опыт ближе к требованиям, недостающее наберёте в работе`}
    >
      <Link className="btn is-quiet" to={buildNodePath('s07')}>
        Вакансии
      </Link>
    </Step>
  );
}

function Steps({ path, data }: { readonly path: Ready; readonly data: ProfessionData }) {
  const { openConsultant } = useShell();
  const owned = path.requirements.filter((item) => item.inProfile).map((item) => item.name);
  const bridge = data.roles ? bridgeRole(data.roles.rows, path.target, path.requirements) : null;
  const texts = professionTexts(path.target, path.forms);
  return (
    <ol className="steps cr-lines">
      <Step
        cls="done"
        title={texts.owned}
        tip={
          owned.length
            ? `${owned.join(', ')}. Покажет работодателю, чем вы уже подходите`
            : 'Пока ни одного частого требования профессии нет в профиле'
        }
      >
        <span className="cr-sec-r num step-meta">{requirementsMeta(path.requirements)}</span>
      </Step>
      <Step cls="now is-next" title={texts.check} tip="Подтвердит навыки в профиле">
        {data.checkReady ? (
          <Link className="btn is-primary" to={skillCheckPath(path.target)}>
            Проверить
          </Link>
        ) : null}
      </Step>
      <Step
        cls=""
        title="Пример из вашего опыта"
        tip="Что решали вы и какое число получили. Одна история для письма и интервью"
      >
        <button className="btn is-quiet" type="button" onClick={() => openConsultant()}>
          Рассказать
        </button>
      </Step>
      {bridge ? <BridgeStep title={bridge.label} vacancies={bridge.vacancies ?? 0} /> : null}
    </ol>
  );
}

function PathLead({ path, data }: { readonly path: Ready; readonly data: ProfessionData }) {
  const bridge = data.roles ? bridgeRole(data.roles.rows, path.target, path.requirements) : null;
  const texts = professionTexts(path.target, path.forms);
  return (
    <>
      <section className="card cr-card cr-next cr-desk" aria-labelledby="path-title">
        <p className="cr-kicker">Новая роль</p>
        <div className="cr-sec-h">
          <h2 className="cr-h-xl" id="path-title">
            {texts.path}
          </h2>
          <InfoTip
            label="Как посчитано"
            text={`Частые требования — из ${path.sampleSize} вакансий профессии за 30 дней.`}
          />
        </div>
        {bridge ? <p className="cr-sum">Через промежуточную роль: {bridge.label}</p> : null}
      </section>
      <section className="card cr-card cr-desk" aria-labelledby="steps-title">
        <div className="cr-sec-h">
          <h2 id="steps-title">Шаги в профессию</h2>
        </div>
        <Steps path={path} data={data} />
      </section>
    </>
  );
}

function EmptyLead(props: {
  readonly title: string;
  readonly line?: string;
  /** Пояснение, которого на 390 нет (макет «меньше текста»). */
  readonly cut?: boolean;
  readonly to: string;
  readonly action: string;
  /** Тихое «Сменить профессию» рядом с главным действием. */
  readonly canChange?: boolean;
}) {
  return (
    <section className="card cr-card cr-next" aria-labelledby="path-title">
      <h2 className="cr-h-xl" id="path-title">
        {props.title}
      </h2>
      {props.line ? <p className={props.cut ? 'cr-sum cr-cut' : 'cr-sum'}>{props.line}</p> : null}
      <div className="cr-form-act">
        <Link className="btn is-primary is-lg" to={props.to}>
          {props.action}
        </Link>
        {props.canChange ? (
          <Link className="btn is-quiet" to={choosePath}>
            Сменить профессию
          </Link>
        ) : null}
      </div>
    </section>
  );
}

/** Макет career#sostoyaniya: вакансий нет совсем — переназвать роль, есть мало — взять похожую. */
function TooFew({ sampleSize }: { readonly sampleSize: number }) {
  if (sampleSize === 0)
    return (
      <EmptyLead
        title="По этой роли мало данных"
        line="Назовите роль иначе, например «продакт-менеджер», а не «продакт»."
        to={choosePath}
        action="Сменить профессию"
      />
    );
  return (
    <EmptyLead
      title="Мало вакансий для разбора"
      line="Вакансий пока мало, чтобы назвать требования. Посмотрите похожую роль."
      cut
      to={buildNodePath('s10')}
      action="Выбрать похожую роль"
      canChange
    />
  );
}

function PathBody({ data, retry }: { readonly data: ProfessionData; readonly retry: () => void }) {
  const narrow = useNarrowScreen();
  const { path } = data;
  if (path.state === 'no_target')
    return (
      <EmptyLead
        title="Какую профессию вы осваиваете?"
        to={choosePath}
        action="Выбрать профессию"
      />
    );
  if (path.state === 'source_unavailable')
    return <BlockError text="Вакансии профессии не прочитались." onRetry={retry} />;
  if (path.state === 'too_few') return <TooFew sampleSize={path.sampleSize} />;
  if (narrow) return <ProfessionMobile path={path} data={data} />;
  return (
    <>
      <PathLead path={path} data={data} />
      <div className="cr-two cr-top">
        <ProfessionMoney wage={path.wage} current={data.currentIncome} answer={path.lowerIncome} />
        <ProfessionResponses {...path.responses} />
      </div>
    </>
  );
}

/** S11 «Карьера» при «Меняю профессию»: путь в профессию и доход при переходе. */
export function ProfessionScreen({
  node,
  state,
}: {
  readonly node: B640Node;
  readonly state?: string;
}) {
  const load = useLoad(loadProfession);
  return (
    <div className="page cr-page" {...pageAttrs(node, state)}>
      {load.state === 'loading' ? (
        <BlockSkeleton label="Собираем путь в профессию" rows={4} />
      ) : load.state === 'error' ? (
        <BlockError text="Не удалось загрузить путь в профессию." onRetry={load.retry} />
      ) : (
        <PathBody data={load.data} retry={load.retry} />
      )}
    </div>
  );
}
