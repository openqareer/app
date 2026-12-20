import { t } from '../../../../shared/i18n/t';
import { Icon, Link } from '../kit';
import { buildNodePath } from '../routes';
import { conditionsPath } from './careerPaths';
import { OwnRole } from './OwnRole';

/** s09 без ролей на 1440 (макет career#pusto): объяснение с «Добавить опыт» и открытые разделы. */
function RolesEmptyDesk({ onOwnRoleAdded }: { readonly onOwnRoleAdded: () => void }) {
  return (
    <div className="cr-d-only cr-d-stack">
      <section className="card cr-card cr-next" aria-labelledby="empty-d-title">
        <h2 className="cr-h-xl" id="empty-d-title">
          {t('Роли появятся после опыта')}
        </h2>
        <p className="cr-sum">
          {t('По резюме покажем три роли с зарплатой. Если роль уже знаете, назовите её.')}
        </p>
        <div className="cr-form-act">
          <Link className="btn is-primary is-lg" to={buildNodePath('p04')}>
            {t('Добавить опыт')}
          </Link>
          <OwnRole onAdded={onOwnRoleAdded} label={t('Назвать роль')} />
        </div>
      </section>
      <section className="card cr-card" aria-labelledby="open-d-title">
        <div className="cr-sec-h">
          <h2 id="open-d-title">{t('Уже открыто')}</h2>
        </div>
        <div className="cr-lines">
          <div className="cr-row-line">
            <div className="cr-grow">
              <b>{t('Условия поиска')}</b>
              <span className="cr-s">{t('Город, деньги, формат')}</span>
            </div>
            <Link className="btn is-quiet" to={conditionsPath()}>
              {t('Изменить')}
            </Link>
          </div>
          <div className="cr-row-line">
            <div className="cr-grow">
              <b>{t('Релокация')}</b>
              <span className="cr-s">{t('Работа в другом городе или стране')}</span>
            </div>
            <Link className="btn is-quiet" to={buildNodePath('c06')}>
              {t('Открыть')}
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

/** s09 на 390 без ролей (макет career#pusto): объяснение, открытые разделы и «Добавить опыт» над таб-баром. */
export function RolesEmpty({
  desk,
  onOwnRoleAdded,
}: {
  readonly desk: boolean;
  readonly onOwnRoleAdded: () => void;
}) {
  return (
    <>
      {desk ? <RolesEmptyDesk onOwnRoleAdded={onOwnRoleAdded} /> : null}
      <RolesEmptyMobile onOwnRoleAdded={onOwnRoleAdded} />
    </>
  );
}

/** Макет career#pusto на 390: название и кнопка со стрелкой; нажимается вся строка. */
function OpenRow(props: { readonly title: string; readonly to: string; readonly action: string }) {
  return (
    <li>
      <span className="cr-m-t">
        <b>{props.title}</b>
      </span>
      <Link className="btn is-quiet cr-m-ib" to={props.to}>
        {props.action}
        <Icon name="right" />
      </Link>
    </li>
  );
}

function RolesEmptyMobile({ onOwnRoleAdded }: { readonly onOwnRoleAdded: () => void }) {
  return (
    <div className="cr-mob cr-m-view cr-m-only cr-empty">
      <section className="card cr-card" aria-labelledby="empty-title">
        <div className="cr-sec-h">
          <h2 id="empty-title">{t('Роли появятся после опыта')}</h2>
        </div>
        <div className="cr-form-act">
          <OwnRole onAdded={onOwnRoleAdded} label={t('Назвать роль')} />
        </div>
      </section>
      <section className="card cr-card cr-m-group" aria-labelledby="open-title">
        <div className="cr-sec-h">
          <h2 id="open-title">{t('Уже открыто')}</h2>
        </div>
        <ul className="cr-m-cells">
          <OpenRow title={t('Условия поиска')} to={conditionsPath()} action={t('Изменить')} />
          <OpenRow title={t('Релокация')} to={buildNodePath('c06')} action={t('Открыть')} />
        </ul>
      </section>
      <Link className="btn is-primary is-lg cr-pin" to={buildNodePath('p04')}>
        {t('Добавить опыт')}
      </Link>
    </div>
  );
}
