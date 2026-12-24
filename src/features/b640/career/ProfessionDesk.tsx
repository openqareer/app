import { t } from '../../../../shared/i18n/t';
import { useState } from 'react';
import { Link } from '../kit';
import { buildNodePath } from '../routes';
import { useShell } from '../shell/ShellContext';
import type { ProfessionData, ProfessionPath } from './professionPathApi';
import { bridgeRole, formatFork, missingLine, vacanciesCount } from './professionPathModel';
import { skillCheckPath } from './skillCheckModel';

type Ready = Extract<ProfessionPath, { state: 'ready' }>;
type Bridge = ReturnType<typeof bridgeRole>;

const choosePath = `${buildNodePath('s02')}?status=changing_profession`;

interface HeroProps {
  readonly path: Ready;
  readonly bridge: Bridge;
  readonly money: ProfessionData['money'];
}

function Hero({ path, bridge, money }: HeroProps) {
  const owned = path.requirements.filter((item) => item.inProfile).length;
  const missing = path.requirements.length - owned;
  const wage = path.wage.state === 'ready' ? formatFork(path.wage.min, path.wage.max, money) : null;
  return (
    <section className="card cr-card cr-next cr-desk" aria-labelledby="path-title">
      <p className="cr-kicker">{t('Новая роль')}</p>
      <h2 className="cr-h-xl" id="path-title">
        {path.target}
      </h2>
      <div className="cr-d-money">
        {wage ? <div className="cr-money num">{wage}</div> : null}
        <span className="cr-s num">
          {t(
            '{count, plural, one {# вакансия профессии за 30 дней} few {# вакансии профессии за 30 дней} many {# вакансий профессии за 30 дней} other {# вакансии профессии за 30 дней}}',
            { count: path.sampleSize },
          )}
        </span>
      </div>
      <p className="cr-sum">
        {t('{owned} из {total} требований уже есть в вашем опыте.', {
          owned,
          total: path.requirements.length,
        })}{' '}
        {missingLine(missing)}
      </p>
      {bridge ? (
        <div className="cr-row-line cr-d-step">
          <div className="cr-grow">
            <b>{t('Сначала: {role}', { role: bridge.label })}</b>
            <span className="cr-s num">
              {bridge.wage ? `${bridge.wage} · ` : ''}
              {vacanciesCount(bridge.vacancies ?? 0)}
            </span>
          </div>
        </div>
      ) : null}
      <div className="cr-form-act">
        <Link className="btn is-primary is-lg" to={buildNodePath('s07')}>
          {bridge ? t('Вакансии промежуточной роли') : t('Смотреть вакансии')}
        </Link>
        <Link className="btn is-quiet" to={choosePath}>
          {t('Сменить роль')}
        </Link>
      </div>
    </section>
  );
}

const SHOWN_MISSING = 2;

/** Последняя строка списка: пример из опыта собирает консультант. */
function ExampleRow() {
  const { openConsultant } = useShell();
  return (
    <div className="cr-row-line">
      <div className="cr-grow">
        <b>{t('Пример из вашего опыта')}</b>
        <span className="cr-s">{t('Одна история для письма и интервью')}</span>
      </div>
      <button className="btn is-quiet" type="button" onClick={() => openConsultant()}>
        {t('Рассказать')}
      </button>
    </div>
  );
}

function Missing({ path, checkReady }: { readonly path: Ready; readonly checkReady: boolean }) {
  const missing = path.requirements.filter((item) => !item.inProfile);
  // Макет career#smena: два самых частых навыка, остальные — по «Все N».
  const [all, setAll] = useState(false);
  const shown = all ? missing : missing.slice(0, SHOWN_MISSING);
  return (
    <section className="card cr-card cr-desk" aria-labelledby="miss-title">
      <div className="cr-sec-h">
        <h2 id="miss-title">{t('Чего не хватает')}</h2>
        {missing.length > SHOWN_MISSING ? (
          <button
            className="btn is-quiet"
            type="button"
            aria-expanded={all}
            onClick={() => setAll(!all)}
          >
            {all ? t('Свернуть') : t('Все {count}', { count: missing.length })}
          </button>
        ) : null}
      </div>
      <div className="cr-lines cr-flush">
        {shown.map((item) => (
          <div className="cr-row-line" key={item.name}>
            <div className="cr-grow">
              <b>{item.name}</b>
              <span className="cr-s">
                {t('Есть в {count} из {total} вакансий', {
                  count: item.vacancies,
                  total: path.sampleSize,
                })}
              </span>
            </div>
            {checkReady ? (
              <Link className="btn is-quiet" to={skillCheckPath(path.target)}>
                {t('Проверить навык')}
              </Link>
            ) : null}
          </div>
        ))}
        <ExampleRow />
      </div>
    </section>
  );
}

/** Широкий экран s11 (макет career#smena): новая роль, чего не хватает; доход и отклики — ниже. */
export function ProfessionDesk({
  path,
  data,
}: {
  readonly path: Ready;
  readonly data: ProfessionData;
}) {
  const bridge = data.roles ? bridgeRole(data.roles.rows, path.target, path.requirements) : null;
  return (
    <>
      <Hero path={path} bridge={bridge} money={data.money} />
      <Missing path={path} checkReady={data.checkReady} />
    </>
  );
}
