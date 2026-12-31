import { placeLabel } from '../../../i18n/placeLabel';
import { t } from '../../../../../shared/i18n/t';
import type { B640CompanyPerson } from '../../../../../shared/b640Companies';
import { ActionDock, Icon, InfoTip, Link, StatusLine } from '../../kit';
import { buildNodePath } from '../../routes';
import { useScreenChrome, useShell } from '../../shell/ShellContext';
import { useMockupLayout } from '../useMockupLayout';
import { WideCompanyCard } from '../wide/WideCompanyCard';
import { companyAbout } from '../format';
import { WantButton } from '../list/CompanyRow';
import { RetryLine } from '../RetryLine';
import { writeToLabel } from '../writeTo';
import { useCompanyWant, type CompanyWant } from '../useCompanyWant';
import { CompanyPeople, type PeopleNext } from './CompanyPeople';
import { usePeopleDraft } from './usePeopleDraft';
import { CompanyVacancies } from './CompanyVacancies';
import { useCompany, type CompanyCard } from './useCompany';
import { usePeople } from './usePeople';
import './card-m.css';

function Notice({ card }: { readonly card: CompanyCard }) {
  if (card.load === 'loading') return <StatusLine state="wait" text={t('Загружаем компанию')} />;
  if (card.load === 'missing') {
    return (
      <div className="vl-empty" role="status">
        <p className="vl-empty-t">{t('Подходящих вакансий в этой компании нет')}</p>
        <p className="row-sub">{t('У неё нет вакансий по вашим ролям и условиям.')}</p>
        <Link className="btn" to={buildNodePath('v10')}>
          {t('К списку компаний')}
        </Link>
      </div>
    );
  }
  return <RetryLine text={t('Компания не загрузилась.')} onRetry={card.retry} line />;
}

type LoadedCard = CompanyCard & { readonly details: NonNullable<CompanyCard['details']> };

function WantLine({ busy, onCancel }: { readonly busy: boolean; readonly onCancel: () => void }) {
  return (
    <div className="co-want">
      <p className="co-wantline" role="status">
        <Icon name="check" />
        <span>{t('В списке «Хочу»')}</span> ·{' '}
        <button className="row-act" type="button" disabled={busy} onClick={onCancel}>
          {t('Отменить')}
        </button>
      </p>
    </div>
  );
}

interface HeadProps {
  readonly card: LoadedCard;
  readonly want: CompanyWant;
  /** Знакомый из круга 1: главное действие шапки — написать ему. */
  readonly known: B640CompanyPerson | undefined;
  /** Открыть черновик знакомому в его строке «Людей компании». */
  readonly onWrite: (person: B640CompanyPerson) => void;
}

/** «Написать <имя>» знакомому из круга 1 и «Хочу в компанию», пока компании нет в списке «Хочу». */
function HeadActions({ card, want, known, onWrite }: HeadProps) {
  const { company } = card.details;
  return (
    <>
      {known ? (
        <button className="btn is-primary" type="button" onClick={() => onWrite(known)}>
          <Icon name="send" />
          {writeToLabel(known.name ?? '')}
        </button>
      ) : null}
      {company.want ? null : (
        <WantButton
          company={company}
          busy={want.busyKey === company.key}
          small={false}
          onWant={(target) => void want.toggle(target)}
        />
      )}
    </>
  );
}

/** На 1440 действия шапки справа от названия, на 390 — в закреплённой панели над навигацией.
 *  Рендерятся оба блока, ширину переключает CSS: так шапка не зависит от того, успел ли сработать медиазапрос в JS. */
function Head(props: HeadProps) {
  const { company } = props.card.details;
  const facts = [company.location ? placeLabel(company.location) : null, company.industry]
    .filter(Boolean)
    .join(' · ');
  const about = companyAbout(company);
  const hasActions = Boolean(props.known) || !company.want;
  return (
    <section className="lead co-head" aria-labelledby="co-name">
      <h2 className="lead-title is-long" id="co-name">
        {company.name}
        {about ? <InfoTip label={t('О компании')} text={about} /> : null}
      </h2>
      {facts ? <p className="lead-text">{facts}</p> : null}
      {hasActions ? (
        <div className="actions co-head-acts">
          <HeadActions {...props} />
        </div>
      ) : null}
      {hasActions ? <ActionDock primary={<HeadActions {...props} />} /> : null}
      {props.want.failed ? (
        <RetryLine text={t('Не удалось сохранить отметку')} onRetry={props.want.retry} />
      ) : null}
    </section>
  );
}

function peopleNext(card: LoadedCard): PeopleNext {
  const only = card.vacancies[0];
  if (card.details.roleTotal === 1 && only) return { kind: 'vacancy', vacancyId: only.cluster.id };
  if (card.details.roleTotal > 1) return { kind: 'vacancies' };
  return { kind: 'recruiter', company: card.details.company.name };
}

interface LoadedProps {
  readonly card: LoadedCard;
  readonly companyId: string;
  readonly openedId: string | undefined;
}

function Loaded({ card, companyId, openedId }: LoadedProps) {
  const { company } = card.details;
  const want = useCompanyWant(card.markWant);
  const people = usePeople(companyId, true, openedId);
  const wide = useMockupLayout();
  const { draft, onWrite } = usePeopleDraft();
  const known = people.people.find(
    (person) => person.circle === 1 && person.name && person.message,
  );
  if (wide) {
    return (
      <WideCompanyCard
        card={card}
        want={want}
        people={people}
        next={peopleNext(card)}
        openedId={openedId}
        draft={draft}
        known={known}
        onWrite={onWrite}
      />
    );
  }
  return (
    <>
      {company.want ? (
        <WantLine
          busy={want.busyKey === company.key}
          onCancel={() => void want.toggle({ key: company.key, name: company.name, want: true })}
        />
      ) : null}
      <div className="col col-wide">
        <Head card={card} want={want} known={known} onWrite={onWrite} />
        <CompanyVacancies
          vacancies={card.vacancies}
          total={card.details.roleTotal}
          others={card.details.otherVacancies}
          othersTotal={card.details.otherTotal}
          openedId={openedId}
          applications={card.details.applications}
          moreBusy={card.moreBusy}
          moreFailed={card.moreFailed}
          onMore={() => void card.loadMore()}
        />
        <CompanyPeople state={people} next={peopleNext(card)} draft={draft} />
      </div>
    </>
  );
}

/** Узел v10b: карточка компании — отметка «Хочу», вакансии по ролям и люди компании. */
export function CompanyScreen({ companyId }: { readonly companyId: string }) {
  const openedId = new URLSearchParams(useShell().search).get('vacancy') ?? undefined;
  const card = useCompany(companyId, openedId);
  const name = card.details?.company.name;
  const wide = useMockupLayout();
  // g19: на широком экране и телефоне в верхней полосе раздел, а название — в шапке карточки.
  useScreenChrome({ title: wide ? t('Вакансии') : name, crumb: name });
  return (
    <div
      className={wide ? 'page cow cow-card' : 'page'}
      data-b640-node="v10b"
      data-b640-section="companies"
    >
      {card.load === 'ready' && card.details ? (
        <Loaded card={{ ...card, details: card.details }} companyId={companyId} openedId={openedId} />
      ) : (
        <Notice card={card} />
      )}
    </div>
  );
}
