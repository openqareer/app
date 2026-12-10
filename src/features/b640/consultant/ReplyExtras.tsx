import type { CandidateMemory } from '../../coach/coachApi';
import { useState } from 'react';
import { Icon } from '../kit/Icon';
import { Link } from '../shell/Link';
import { dismissOffer, isOfferDismissed } from './dismissedOffers';
import { actionLink, linkedRecords, type ConsultantReplyExtras } from './replyModel';

export interface ReplyExtrasProps {
  readonly extras: ConsultantReplyExtras;
  readonly memory: readonly CandidateMemory[];
}

function RefCard({ statement }: { readonly statement: string }) {
  const profile = actionLink('profile');
  return (
    <div className="ref">
      <b>{statement}</b>
      {profile ? (
        <Link className="btn is-quiet" to={profile.to}>
          {profile.label}
        </Link>
      ) : null}
    </div>
  );
}

/**
 * K1: под ответом консультанта — записи профиля, на которые он опирается,
 * и шаги в разделы кабинета. Первое действие обычное, остальные тихие.
 */
export function ReplyExtras({ extras, memory }: ReplyExtrasProps) {
  const [dismissed, setDismissed] = useState(() => isOfferDismissed(extras.messageId));
  const records = linkedRecords(extras, memory);
  const offersLetter = extras.actions.includes('letter');
  // «Открыть в профиле» уже стоит в карточке записи: второй такой кнопки под ответом не нужно.
  const shown =
    records.length > 0 ? extras.actions.filter((action) => action !== 'profile') : extras.actions;
  const actions = dismissed && offersLetter ? [] : shown;
  if (records.length === 0 && actions.length === 0) return null;
  return (
    <>
      {records.map((record) => (
        <RefCard key={record.id} statement={record.statement} />
      ))}
      {actions.length > 0 ? (
        <div className="msg-acts">
          {actions.map((action, index) => {
            const link = actionLink(action, extras.vacancyId);
            if (!link) return null;
            return (
              <Link
                key={action}
                className={`btn ${index === 0 ? 'is-line' : 'is-quiet'}`}
                to={link.to}
              >
                <Icon name={link.icon} />
                {link.label}
              </Link>
            );
          })}
          {offersLetter ? (
            <button
              className="btn is-quiet"
              type="button"
              onClick={() => {
                dismissOffer(extras.messageId);
                setDismissed(true);
              }}
            >
              Не сейчас
            </button>
          ) : null}
        </div>
      ) : null}
    </>
  );
}
