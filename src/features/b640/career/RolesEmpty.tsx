import { Icon, Link } from '../kit';
import { buildNodePath } from '../routes';
import { conditionsPath } from './careerPaths';
import { OwnRole } from './OwnRole';

/** s09 на 390 без ролей (макет career#pusto): объяснение, открытые разделы и «Добавить опыт» над таб-баром. */
export function RolesEmpty({ onOwnRoleAdded }: { readonly onOwnRoleAdded: () => void }) {
  return (
    <div className="cr-mob cr-m-view cr-empty">
      <section className="card cr-card" aria-labelledby="empty-title">
        <div className="cr-sec-h">
          <h2 id="empty-title">Роли появятся после опыта</h2>
        </div>
        <div className="cr-form-act">
          <OwnRole onAdded={onOwnRoleAdded} label="Назвать роль" />
        </div>
      </section>
      <section className="card cr-card cr-m-group" aria-labelledby="open-title">
        <div className="cr-sec-h">
          <h2 id="open-title">Уже открыто</h2>
        </div>
        <ul className="cr-m-cells">
          <li>
            <Link to={conditionsPath()}>
              <span className="cr-m-t">
                <b>Условия поиска</b>
              </span>
              <Icon name="right" />
            </Link>
          </li>
          <li>
            <Link to={buildNodePath('c06')}>
              <span className="cr-m-t">
                <b>Релокация</b>
              </span>
              <Icon name="right" />
            </Link>
          </li>
        </ul>
      </section>
      <Link className="btn is-primary is-lg cr-pin" to={buildNodePath('p04')}>
        Добавить опыт
      </Link>
    </div>
  );
}
