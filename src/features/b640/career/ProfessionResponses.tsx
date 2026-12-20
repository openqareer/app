import { t } from '../../../../shared/i18n/t';
import { rich } from '../../i18n/rich';
import { Link } from '../kit';
import { buildNodePath } from '../routes';

/** «Отклики в новой роли» (макет career#smena, обе ширины). */
export function ProfessionResponses(props: { readonly sent: number; readonly invited: number }) {
  return (
    <section className="card cr-card" aria-labelledby="resp-title">
      <div className="cr-sec-h">
        <h2 id="resp-title" className="s11-resp-t">
          {t('Отклики в новой роли')}
        </h2>
      </div>
      <p className="cr-sum s11-resp-n">
        {rich(
          props.invited === 0
            ? t('Отправлено <b>{sent}</b>, приглашений пока нет', { sent: props.sent })
            : t('Отправлено <b>{sent}</b>, приглашений <b>{invited}</b>', {
                sent: props.sent,
                invited: props.invited,
              }),
          { b: (text) => <span className="num">{text}</span> },
        )}
      </p>
      <div className="cr-form-act">
        <Link className="btn is-quiet" to={buildNodePath('o01')}>
          {t('Открыть отклики')}
        </Link>
      </div>
    </section>
  );
}
