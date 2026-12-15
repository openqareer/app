import { Link } from '../kit';
import { buildNodePath } from '../routes';
import type { RolesData } from './careerApi';
import { OwnRole } from './OwnRole';

const PRIMARY = 'btn is-primary is-lg';

/** B811: опыт есть, а ролей нет — что не так и одно действие, без тупика. */
export function RolesNone({
  cause,
  onOwnRoleAdded,
}: {
  readonly cause: NonNullable<RolesData['emptyCause']>;
  readonly onOwnRoleAdded: () => void;
}) {
  const unconfirmed = cause === 'unconfirmed';
  return (
    <section className="card cr-card" aria-labelledby="none-title">
      <div className="cr-sec-h">
        <h2 id="none-title">Ролей пока нет</h2>
      </div>
      <p className="cr-sum">
        {unconfirmed
          ? 'Вы ещё не подтвердили, что мы прочитали ваш опыт верно.'
          : 'По вашему опыту роли не нашлись.'}
      </p>
      <div className="cr-form-act">
        {unconfirmed ? (
          <Link className={PRIMARY} to={buildNodePath('p06')}>
            Проверить профиль
          </Link>
        ) : (
          <OwnRole onAdded={onOwnRoleAdded} label="Назвать роль" triggerClass={PRIMARY} />
        )}
      </div>
    </section>
  );
}
