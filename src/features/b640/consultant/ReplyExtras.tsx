import type { CandidateMemory } from '../../coach/coachApi';
import { Icon } from '../kit/Icon';
import { Link } from '../shell/Link';
import { actionLink, linkedRecords, type ConsultantReplyExtras } from './replyModel';

export interface ReplyExtrasProps {
  readonly extras: ConsultantReplyExtras;
  readonly memory: readonly CandidateMemory[];
}

/**
 * K1: под ответом консультанта — записи профиля, на которые он опирается,
 * и шаги в разделы кабинета. Первое действие обычное, остальные тихие.
 */
export function ReplyExtras({ extras, memory }: ReplyExtrasProps) {
  const records = linkedRecords(extras, memory);
  if (records.length === 0 && extras.actions.length === 0) return null;
  // Макет K1: ссылка в профиль стоит внутри карточки записи, остальные шаги — под ней.
  const inCard = records.length > 0 && extras.actions.includes('profile');
  const actions = inCard ? extras.actions.filter((action) => action !== 'profile') : extras.actions;
  const profile = actionLink('profile');
  return (
    <>
      {records.map((record, at) => (
        <div className="ref" key={record.id}>
          <b>{record.statement}</b>
          {inCard && at === records.length - 1 ? (
            <Link className="btn is-quiet" to={profile.to}>
              <Icon name={profile.icon} />
              {profile.label}
            </Link>
          ) : null}
        </div>
      ))}
      {actions.length > 0 ? (
        <div className="msg-acts">
          {actions.map((action, index) => {
            const link = actionLink(action);
            return (
              <Link
                key={action}
                className={`btn is-sm${index === 0 ? '' : ' is-quiet'}`}
                to={link.to}
              >
                <Icon name={link.icon} />
                {link.label}
              </Link>
            );
          })}
        </div>
      ) : null}
    </>
  );
}
