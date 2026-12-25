import { t } from '../../../../shared/i18n/t';
import { isRussianInterface } from '../../../../shared/i18n/dates';
import { useState } from 'react';
import { Icon, Link } from '../kit';
import { buildNodePath } from '../routes';
import { useShell } from '../shell/ShellContext';
import type { ProfessionData, ProfessionPath } from './professionPathApi';
import { bridgeRole, formatFork, vacanciesCount } from './professionPathModel';
import { ProfessionIncomeMobile } from './ProfessionIncomeMobile';
import { ProfessionResponses } from './ProfessionResponses';
import { skillCheckPath } from './skillCheckModel';

type Ready = Extract<ProfessionPath, { state: 'ready' }>;

const choosePath = `${buildNodePath('s02')}?status=changing_profession`;

type Missing = Ready['requirements'][number];

const SHOWN_MISSING = 2;

/** Последняя строка списка: пример из опыта собирает консультант. */
function ExampleCell() {
  const { openConsultant } = useShell();
  return (
    <li>
      <span className="cr-m-t">
        <b>{t('Пример из вашего опыта')}</b>
        <small>{t('Одна история для письма и интервью')}</small>
      </span>
      <button className="btn is-quiet cr-m-ib" type="button" onClick={() => openConsultant()}>
        {t('Рассказать')}
        <Icon name="right" />
      </button>
    </li>
  );
}

function MissingCells(props: {
  readonly missing: readonly Missing[];
  readonly target: string;
  readonly sample: number;
  /** « продакт-менеджера», если название роли склоняется. */
  readonly whose: string;
}) {
  const [all, setAll] = useState(false);
  const shown = all ? props.missing : props.missing.slice(0, SHOWN_MISSING);
  return (
    <section className="card cr-card cr-m-group" aria-labelledby="pm-miss">
      <div className="cr-sec-h">
        <h2 id="pm-miss">{t('Чего не хватает')}</h2>
        {props.missing.length > SHOWN_MISSING ? (
          <button
            className="btn is-quiet"
            type="button"
            aria-expanded={all}
            onClick={() => setAll(!all)}
          >
            {all ? t('Свернуть') : t('Все {count}', { count: props.missing.length })}
          </button>
        ) : null}
      </div>
      <ul className="cr-m-cells">
        {shown.map((item) => (
          <li key={item.name}>
            <span className="cr-m-t">
              <b>{item.name}</b>
              <small>
                {t(
                  '{total, plural, one {Есть в {count} из # вакансии{whose}} other {Есть в {count} из # вакансий{whose}}}',
                  { count: item.vacancies, total: props.sample, whose: props.whose },
                )}
              </small>
            </span>
            <Link
              className="btn is-quiet cr-m-ib"
              to={skillCheckPath(props.target)}
              aria-label={t('Проверить навык: {name}', { name: item.name })}
            >
              {t('Проверить навык')}
              <Icon name="right" />
            </Link>
          </li>
        ))}
        <ExampleCell />
      </ul>
    </section>
  );
}

function Hero(props: {
  readonly path: Ready;
  readonly bridge: ReturnType<typeof bridgeRole>;
  readonly money: ProfessionData['money'];
}) {
  const { path, bridge, money } = props;
  const owned = path.requirements.filter((item) => item.inProfile).length;
  const wage =
    path.wage?.state === 'ready' ? formatFork(path.wage.min, path.wage.max, money) : null;
  return (
    <section className="card cr-card cr-m-hero" aria-labelledby="pm-title">
      <p className="cr-kicker">{t('Новая роль')}</p>
      <h2 className="cr-h-xl" id="pm-title">
        {path.target}
      </h2>
      {wage ? <p className="cr-m-wage num">{wage}</p> : null}
      <p className="cr-s">
        {t(
          '{count, plural, one {# вакансия за месяц} few {# вакансии за месяц} many {# вакансий за месяц} other {# вакансии за месяц}}',
          { count: path.sampleSize },
        )}
      </p>
      <p className="cr-sum">
        {t('{owned} из {total} требований уже есть.', { owned, total: path.requirements.length })}
      </p>
      {bridge ? (
        <div className="cr-m-bridge">
          <b>{t('Сначала: {role}', { role: bridge.label })}</b>
          <span className="num">
            {bridge.wage ? `${bridge.wage} · ` : ''}
            {vacanciesCount(bridge.vacancies ?? 0)}
          </span>
        </div>
      ) : null}
      <Link className="btn is-quiet cr-m-link" to={choosePath}>
        {t('Сменить роль')}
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
      <Hero path={path} bridge={bridge} money={data.money} />
      <MissingCells
        missing={path.requirements.filter((item) => !item.inProfile)}
        target={path.target}
        sample={path.sampleSize}
        whose={path.forms && isRussianInterface() ? ` ${path.forms.genitive}` : ''}
      />
      <ProfessionIncomeMobile path={path} data={data} bridge={bridge} />
      {path.responses ? <ProfessionResponses {...path.responses} /> : null}
      <Link className="btn is-primary is-lg cr-pin" to={buildNodePath('s07')}>
        {bridge ? t('Вакансии промежуточной роли') : t('Смотреть вакансии')}
      </Link>
    </div>
  );
}
