import { t } from '../../../../shared/i18n/t';
import { importOrder } from '../../i18n/importOrder';
import { useState } from 'react';
import { getConnections, type CandidateConnection } from '../../coach/coachApi';
import type { ResumeDraft, ResumeStudioView } from '../../resume/resumeTypes';
import { Icon } from '../kit';
import { buildNodePath } from '../routes';
import { CONSULTANT_PATH } from '../shell/navigation';
import { BlockError } from '../today/parts';
import { useLoad, type Load } from '../today/useLoad';
import { hhOffered } from './hhOffer';
import { importedDay } from './importedDay';
import { Cell, MobileGroup, MoreCell } from './MobileCells';
import { loadVersions, type ProfileTerms } from './profileAsideApi';
import { versionDate, versionPath } from './profileAsideModel';
import { foldList, MOBILE_SHOWN } from './profileMobileModel';
import { headLine } from './profileModel';
import { ProfileLists } from './ProfileLists';
import { RoleResumeActions } from './RoleResumeActions';
import { ResumeMeta } from './RoleResumeMeta';
import { useRoleLanguages } from './useRoleLanguages';

interface ReadyProps {
  readonly draft: ResumeDraft;
  readonly terms: Load<ProfileTerms>;
}

/** «Готовые резюме»: по резюме на роль поиска, открыть и скачать значками. */
function ReadyResumes({ draft, terms }: ReadyProps) {
  const roles = terms.state === 'ready' ? terms.data.roles : [];
  const titles = roles.length > 0 ? roles : [headLine(draft) || t('Резюме')];
  const choices = useRoleLanguages();
  const [open, setOpen] = useState(false);
  const { shown, rest } = foldList(titles, open);
  return (
    <MobileGroup title={t('Готовые резюме')}>
      <ul className="pf-m-list">
        {shown.map((title) => (
          <li className="pf-m-cell is-doc" key={title}>
            <Icon name="file" className="pf-m-ci" />
            <span className="pf-m-ct">
              <b>{title}</b>
              <ResumeMeta title={title} draft={draft} choices={choices} as="small" />
            </span>
            <RoleResumeActions title={title} openIcon="eye" />
          </li>
        ))}
        {rest > 0 ? <MoreCell count={rest} onClick={() => setOpen(true)} /> : null}
        <Cell to={CONSULTANT_PATH} title={t('Улучшить с ИИ-консультантом')} icon="sparkle" />
      </ul>
    </MobileGroup>
  );
}

function VacancyResumes() {
  const versions = useLoad(loadVersions);
  if (versions.state === 'loading') return null;
  if (versions.state === 'error') {
    return <BlockError text={t('Резюме под вакансии не загрузились')} onRetry={versions.retry} />;
  }
  const { total, items } = versions.data;
  if (total === 0) return null;
  const shown = items.slice(0, MOBILE_SHOWN);
  const rest = total - shown.length;
  return (
    <MobileGroup title={t('Под вакансии · {total}', { total })}>
      <ul className="pf-m-list">
        {shown.map((item) => (
          <Cell
            key={item.id}
            to={versionPath(item)}
            title={item.title}
            sub={versionDate(item.updatedAt)}
          />
        ))}
        {rest > 0 ? <Cell to={buildNodePath('o01')} title={t('Ещё {rest}', { rest })} /> : null}
      </ul>
    </MobileGroup>
  );
}

const readConnections = (): Promise<CandidateConnection[]> => getConnections();

/** «Откуда опыт»: площадки и файл; прочитанное помечено, остальное открывается. */
function Sources({ view }: { readonly view: ResumeStudioView }) {
  const load = useLoad(readConnections);
  const connections = load.state === 'ready' ? load.data : [];
  const hh = importedDay(connections, 'hh') !== undefined;
  const linkedin = importedDay(connections, 'linkedin') !== undefined;
  const hhCell = (
    <Cell
      to={buildNodePath('a11')}
      title="hh.ru"
      value={hh ? t('перенесено') : null}
      chevron={!hh}
    />
  );
  const linkedinCell = (
    <Cell
      to={buildNodePath('a03')}
      title="LinkedIn"
      value={linkedin ? t('перенесено') : null}
      chevron={!linkedin}
    />
  );
  const [first, last] = importOrder(
    hhOffered(load.state === 'ready' ? load.data : null) ? hhCell : null,
    linkedinCell,
  );
  return (
    <MobileGroup title={t('Откуда опыт')}>
      <ul className="pf-m-list">
        {first}
        <Cell
          to={buildNodePath(view.reader ? 'p06' : 'p04')}
          title={t('Файл резюме')}
          value={view.reader ? t('прочитан') : null}
          label={view.reader ? t('Файл резюме прочитан: как мы прочитали') : undefined}
        />
        {last}
      </ul>
    </MobileGroup>
  );
}

export function MobileResumes({
  view,
  draft,
  terms,
}: ReadyProps & { readonly view: ResumeStudioView }) {
  return (
    <>
      <ReadyResumes draft={draft} terms={terms} />
      <VacancyResumes />
      <MobileGroup title={t('Остальное в резюме')}>
        <div className="pf-m-folds">
          <ProfileLists draft={draft} compact />
        </div>
      </MobileGroup>
      <Sources view={view} />
    </>
  );
}
