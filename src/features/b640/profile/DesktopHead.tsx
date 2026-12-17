import { t } from '../../../../shared/i18n/t';
import type { CandidateStatusState } from '../../../../shared/candidateStatus';
import { useCandidateMediaSrc } from '../../resume/candidateMediaSrc';
import type { ResumeDraft } from '../../resume/resumeTypes';
import { initialsFor } from '../../shell/accountIdentity';
import { Icon, Link } from '../kit';
import { buildNodePath } from '../routes';
import { CONSULTANT_PATH } from '../shell/navigation';
import type { Load } from '../today/useLoad';
import { DesktopCity } from './DesktopCity';
import { nextQuestion } from './partTwoModel';
import type { ProfileTerms } from './profileAsideApi';
import { rolesTotalLine, useNudgeLater, useRolesTotal } from './useSearchRoles';

interface HeadProps {
  readonly draft: ResumeDraft;
  readonly status: Load<CandidateStatusState>;
  readonly terms: Load<ProfileTerms>;
}

function Who({ draft, status }: Omit<HeadProps, 'terms'>) {
  const name = draft.candidate.fullName?.trim();
  const photo = useCandidateMediaSrc(draft.candidate.photoMediaId);
  return (
    <div className="who">
      <div className="av-w">
        {photo ? (
          <img className="avatar" src={photo} alt={t('Фото профиля')} width={64} height={64} />
        ) : (
          <span className="avatar" aria-hidden="true">
            {initialsFor(name)}
          </span>
        )}
        <Link className="av-edit" to={buildNodePath('p08')} aria-label={t('Изменить фото')}>
          <Icon name="camera" />
        </Link>
      </div>
      <div className="grow">
        <h2 id="mx-name">{name || t('Имя не указано')}</h2>
        <DesktopCity draft={draft} />
      </div>
      {status.state === 'ready' ? (
        <div className="st-box">
          <span className="pill">{status.data.current.title}</span>
          <Link className="btn is-quiet" to={buildNodePath('s02')}>
            {t('Сменить статус')}
          </Link>
        </div>
      ) : null}
    </div>
  );
}

/** «Ищу работу как»: роли поиска, число вакансий и переходы. */
function Fork({ terms }: { readonly terms: Load<ProfileTerms> }) {
  const titles = terms.state === 'ready' ? terms.data.titles : [];
  const total = rolesTotalLine(useRolesTotal(titles));
  if (terms.state !== 'ready') return null;
  const { roles } = terms.data;
  return (
    <div className="fork" role="group" aria-labelledby="mx-fork">
      <div className="fork-t">
        <h3 id="mx-fork">{t('Ищу работу как')}</h3>
        {roles.length > 0 ? (
          <ul className="fork-r">
            {roles.map((role) => (
              <li key={role}>{role}</li>
            ))}
          </ul>
        ) : (
          <p className="s">{t('Роли не выбраны')}</p>
        )}
        {total ? <p className="s">{total}</p> : null}
      </div>
      <div className="fork-a">
        {roles.length > 0 ? (
          <Link className="btn is-primary" to={buildNodePath('s07')}>
            {t('Смотреть вакансии')}
          </Link>
        ) : null}
        <Link className="btn is-quiet" to={buildNodePath('s09')}>
          {roles.length > 0 ? t('Изменить роли') : t('Выбрать роли')}
        </Link>
        <Link className="btn is-quiet" to={buildNodePath('s10')}>
          <Icon name="plus" />
          {t('Своя роль')}
        </Link>
      </div>
    </div>
  );
}

export function DesktopHead({ draft, status, terms }: HeadProps) {
  return (
    <section className="card o13-me" aria-labelledby="mx-name">
      <Who draft={draft} status={status} />
      <Fork terms={terms} />
    </section>
  );
}

/** Просьба рассказать о результатах, пока есть место работы без них. */
export function DesktopNudge({ draft }: { readonly draft: ResumeDraft }) {
  const { later, dismiss } = useNudgeLater();
  // Есть место без результатов или без размера команды — есть о чём рассказать.
  const missing =
    nextQuestion(draft) !== null ||
    draft.experience.some((entry) => entry.bulletMemoryIds.length === 0);
  if (later || !missing) return null;
  return (
    <section className="card nudge o13-nudge" aria-labelledby="mx-next">
      <div className="o13-nudge-t">
        <h2 id="mx-next" className="q-title">
          {t('Расскажите, чего вы добились на работе')}
        </h2>
        <p>
          {t('Ваши результаты появятся в резюме и письмах: работодатель сразу увидит, чем вы сильны.')}
        </p>
      </div>
      <div className="form-act">
        <Link className="btn is-line" to={CONSULTANT_PATH}>
          <Icon name="chat" />
          {t('Рассказать')}
        </Link>
        <button type="button" className="btn is-quiet" onClick={dismiss}>
          {t('Не сейчас')}
        </button>
      </div>
    </section>
  );
}
