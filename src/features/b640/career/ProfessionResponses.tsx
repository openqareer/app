import { Link } from '../kit';
import { buildNodePath } from '../routes';

/** «Отклики в новой роли» (макет career#smena, обе ширины). */
export function ProfessionResponses(props: { readonly sent: number; readonly invited: number }) {
  return (
    <section className="card cr-card" aria-labelledby="resp-title">
      <div className="cr-sec-h">
        <h2 id="resp-title" className="s11-resp-t">
          Отклики в новой роли
        </h2>
      </div>
      <p className="cr-sum s11-resp-n">
        Отправлено <span className="num">{props.sent}</span>, приглашений{' '}
        {props.invited === 0 ? 'пока нет' : <span className="num">{props.invited}</span>}
      </p>
      <div className="cr-form-act">
        <Link className="btn is-quiet" to={buildNodePath('o01')}>
          Открыть отклики
        </Link>
      </div>
    </section>
  );
}
