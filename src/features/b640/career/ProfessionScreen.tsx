import { t } from '../../../../shared/i18n/t';
import { Link } from '../kit';
import { buildNodePath, type B640Node } from '../routes';
import { BlockError, BlockSkeleton } from '../today/parts';
import { useLoad } from '../today/useLoad';
import { pageAttrs } from './careerPaths';
import { ProfessionDesk } from './ProfessionDesk';
import { ProfessionMobile } from './ProfessionMobile';
import { ProfessionResponses } from './ProfessionResponses';
import { useNarrowScreen } from './useNarrowScreen';
import { ProfessionMoney } from './ProfessionMoney';
import { loadProfession, type ProfessionData } from './professionPathApi';
import { bridgeRole } from './professionPathModel';

const choosePath = `${buildNodePath('s02')}?status=changing_profession`;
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
            {t('Сменить профессию')}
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
        title={t('По этой роли мало данных')}
        line={t('Назовите роль иначе, например «продакт-менеджер», а не «продакт».')}
        to={choosePath}
        action={t('Сменить профессию')}
      />
    );
  return (
    <EmptyLead
      title={t('Мало вакансий для разбора')}
      line={t('Мало вакансий, чтобы назвать требования. Посмотрите похожую роль.')}
      cut
      to={buildNodePath('s10')}
      action={t('Выбрать похожую роль')}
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
        title={t('Какую профессию вы осваиваете?')}
        to={choosePath}
        action={t('Выбрать профессию')}
      />
    );
  if (path.state === 'source_unavailable')
    return <BlockError text={t('Вакансии профессии не прочитались.')} onRetry={retry} />;
  if (path.state === 'too_few') return <TooFew sampleSize={path.sampleSize} />;
  if (narrow) return <ProfessionMobile path={path} data={data} />;
  return (
    <>
      <ProfessionDesk path={path} data={data} />
      <div className="cr-two cr-top">
        <ProfessionMoney
          wage={path.wage}
          current={data.currentIncome}
          currentText={data.currentIncomeText}
          money={data.money}
          answer={path.lowerIncome}
          bridge={data.roles ? bridgeRole(data.roles.rows, path.target, path.requirements) : null}
          target={path.target}
        />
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
        <BlockSkeleton label={t('Собираем путь в профессию')} rows={4} />
      ) : load.state === 'error' ? (
        <BlockError text={t('Не удалось загрузить путь в профессию.')} onRetry={load.retry} />
      ) : (
        <PathBody data={load.data} retry={load.retry} />
      )}
    </div>
  );
}
