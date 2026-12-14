import { Icon, Link } from '../kit';
import { buildNodePath } from '../routes';
import { useShell } from '../shell/ShellContext';
import { pluralRu, vacanciesWord } from '../vacancies/format';
import type { ProfessionData, ProfessionPath } from './professionPathApi';
import { bridgeRole, formatFork } from './professionPathModel';
import { ProfessionIncomeMobile } from './ProfessionIncomeMobile';
import { ProfessionResponses } from './ProfessionResponses';
import { skillCheckPath } from './skillCheckModel';

type Ready = Extract<ProfessionPath, { state: 'ready' }>;

const choosePath = `${buildNodePath('s02')}?status=changing_profession`;

function Missing({ path }: { readonly path: Ready }) {
  const { openConsultant } = useShell();
  const missing = path.requirements.filter((item) => !item.inProfile);
  const total = pluralRu(path.sampleSize, 'вакансии', 'вакансий', 'вакансий');
  const whose = path.forms ? ` ${path.forms.genitive}` : '';
  return (
    <section className="card cr-card cr-m-group" aria-labelledby="pm-miss">
      <div className="cr-sec-h">
        <h2 id="pm-miss">Чего не хватает</h2>
      </div>
      <ul className="cr-m-cells">
        {missing.map((item) => (
          <li key={item.name}>
            <Link to={skillCheckPath(path.target)}>
              <span className="cr-m-t">
                <b>{item.name}</b>
                <small>
                  Есть в {item.vacancies} из {path.sampleSize} {total}
                  {whose}
                </small>
              </span>
              <Icon name="right" />
            </Link>
          </li>
        ))}
        <li>
          <button type="button" onClick={() => openConsultant()}>
            <span className="cr-m-t">
              <b>Пример из вашего опыта</b>
            </span>
            <span className="vh">Рассказать</span>
            <Icon name="right" />
          </button>
        </li>
      </ul>
    </section>
  );
}

function Hero(props: { readonly path: Ready; readonly bridge: ReturnType<typeof bridgeRole> }) {
  const { path, bridge } = props;
  const owned = path.requirements.filter((item) => item.inProfile).length;
  const wage = path.wage?.state === 'ready' ? formatFork(path.wage.min, path.wage.max) : null;
  return (
    <section className="card cr-card cr-m-hero" aria-labelledby="pm-title">
      <p className="cr-kicker">Новая роль</p>
      <h2 className="cr-h-xl" id="pm-title">
        {path.target}
      </h2>
      {wage ? <p className="cr-m-wage num">{wage}</p> : null}
      <p className="cr-s">
        {path.sampleSize} {vacanciesWord(path.sampleSize)} за месяц
      </p>
      <p className="cr-sum">
        {owned} из {path.requirements.length} требований уже есть.
      </p>
      {bridge ? (
        <div className="cr-m-bridge">
          <b>Сначала: {bridge.label}</b>
          <span className="num">
            {bridge.wage ? `${bridge.wage} · ` : ''}
            {bridge.vacancies ?? 0} {vacanciesWord(bridge.vacancies ?? 0)}
          </span>
        </div>
      ) : null}
      <Link className="btn is-quiet cr-m-link" to={choosePath}>
        Сменить роль
      </Link>
    </section>
  );
}

/** s11 на 390 (макет career#smena): новая роль, недостающее, доход и отклики. */
export function ProfessionMobile({
  path,
  data,
}: {
  readonly path: Ready;
  readonly data: ProfessionData;
}) {
  const bridge = data.roles ? bridgeRole(data.roles.rows, path.target, path.requirements) : null;
  return (
    <div className="cr-mob cr-m-view">
      <Hero path={path} bridge={bridge} />
      <Missing path={path} />
      <ProfessionIncomeMobile path={path} data={data} bridge={bridge} />
      {path.responses ? <ProfessionResponses {...path.responses} /> : null}
      <Link className="btn is-primary is-lg cr-pin" to={buildNodePath('s07')}>
        {bridge ? 'Вакансии промежуточной роли' : 'Смотреть вакансии'}
      </Link>
    </div>
  );
}
