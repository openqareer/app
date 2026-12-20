import { t } from '../../../../shared/i18n/t';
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
        <h2 id="none-title">{t('Ролей пока нет')}</h2>
      </div>
      <p className="cr-sum">
        {unconfirmed
          ? t('Вы ещё не подтвердили, что мы прочитали ваш опыт верно.')
          : t('По вашему опыту роли не нашлись.')}
      </p>
      <div className="cr-form-act">
        {unconfirmed ? (
          <Link className={PRIMARY} to={buildNodePath('p06')}>
            {t('Проверить профиль')}
          </Link>
        ) : (
          <OwnRole onAdded={onOwnRoleAdded} label={t('Назвать роль')} triggerClass={PRIMARY} />
        )}
      </div>
    </section>
  );
}
