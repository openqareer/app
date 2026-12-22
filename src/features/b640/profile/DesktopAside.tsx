import { t } from '../../../../shared/i18n/t';
import { importOrder } from '../../i18n/importOrder';
import { getConnections, type CandidateConnection } from '../../coach/coachApi';
import type { ResumeDraft, ResumeStudioView } from '../../resume/resumeTypes';
import { Icon, Link } from '../kit';
import { buildNodePath } from '../routes';
import { CONSULTANT_PATH } from '../shell/navigation';
import { BlockError } from '../today/parts';
import { useLoad, type Load } from '../today/useLoad';
import { shortDay } from './desktopModel';
import { hhOffered } from './hhOffer';
import { importedDay } from './importedDay';
import { loadVersions, type ProfileTerms, type ProfileVersions } from './profileAsideApi';
import { headLine } from './profileModel';
import { RoleResumeActions } from './RoleResumeActions';
import { ResumeMeta } from './RoleResumeMeta';
import { useRoleLanguages } from './useRoleLanguages';

const VERSIONS_ON_DESKTOP = 2;
const THUMB_LINES = 6;

function VersionRows({ versions }: { readonly versions: ProfileVersions }) {
  if (versions.total === 0) return null;
  const items = versions.items.slice(0, VERSIONS_ON_DESKTOP);
  const more = versions.total - items.length;
  return (
    <>
      <h3 className="plus-h">{t('Под вакансии · {total}', { total: versions.total })}</h3>
      <ul className="uv">
        {items.map((item) => (
          <li key={item.id}>
            <div className="grow">
              <b>{item.title}</b>
              <span>{shortDay(item.updatedAt, new Date())}</span>
            </div>
            <Link
              className="btn is-quiet"
              to={
                item.vacancyId
                  ? buildNodePath('v04', { vacancyId: item.vacancyId })
                  : buildNodePath('o01')
              }
              aria-label={t('Открыть: {title}', { title: item.title })}
            >
              {t('Открыть')}
            </Link>
          </li>
        ))}
      </ul>
      {more > 0 ? (
        <Link className="btn is-quiet" to={buildNodePath('o01')}>
          {t('Ещё {more}', { more })}
        </Link>
      ) : null}
    </>
  );
}

interface ResumesProps {
  readonly draft: ResumeDraft;
  readonly terms: Load<ProfileTerms>;
}

/** «Готовые резюме»: по резюме на роль поиска и резюме под вакансии. */
function Resumes({ draft, terms }: ResumesProps) {
  const versions = useLoad(loadVersions);
  const roles = terms.state === 'ready' ? terms.data.roles : [];
  const titles = roles.length > 0 ? roles : [headLine(draft) || t('Резюме')];
  const choices = useRoleLanguages();
  return (
    <section className="card o13-rr" aria-labelledby="mx-rr">
      <div className="sec-h">
        <h2 id="mx-rr">{t('Готовые резюме')}</h2>
      </div>
      {titles.map((title) => (
        <div className="rr" key={title}>
          <span className="thumb" aria-hidden="true">
            {Array.from({ length: THUMB_LINES }, (_, index) => (
              <i key={index} />
            ))}
          </span>
          <div>
            <b>{title}</b>
            <ResumeMeta title={title} draft={draft} choices={choices} as="p" className="s" />
            <div className="act">
              <RoleResumeActions title={title} labeled />
            </div>
          </div>
        </div>
      ))}
      <Link className="btn is-quiet" to={CONSULTANT_PATH}>
        <Icon name="sparkle" />
        {t('Улучшить с ИИ-консультантом')}
      </Link>
      {versions.state === 'error' ? (
        <BlockError text={t('Резюме под вакансии не загрузились')} onRetry={versions.retry} />
      ) : null}
      {versions.state === 'ready' ? <VersionRows versions={versions.data} /> : null}
    </section>
  );
}

const readConnections = (): Promise<CandidateConnection[]> => getConnections();

interface SourceProps {
  readonly logo: React.ReactNode;
  readonly title: string;
  readonly done: string | null;
  readonly doneTo: string;
  readonly connectTo: string;
}

function Source({ logo, title, done, doneTo, connectTo }: SourceProps) {
  return (
    <li>
      <span className="logo" aria-hidden="true">
        {logo}
      </span>
      <div className="grow">
        <b>{title}</b>
      </div>
      {done ? (
        <Link className="src-ok" to={doneTo} aria-label={`${title}: ${done}`}>
          <Icon name="checkc" />
        </Link>
      ) : (
        <Link className="btn is-line" to={connectTo} aria-label={t('Подключить: {title}', { title })}>
          {t('Подключить')}
        </Link>
      )}
    </li>
  );
}

/** «Откуда опыт»: площадки и файл; прочитанное отмечено, остальное подключается. */
function Sources({ view }: { readonly view: ResumeStudioView }) {
  const load = useLoad(readConnections);
  const connections = load.state === 'ready' ? load.data : [];
  const read = (platform: 'hh' | 'linkedin') =>
    importedDay(connections, platform) === undefined ? null : t('перенесено');
  const hh = (
    <Source
      logo="hh"
      title="hh.ru"
      done={read('hh')}
      doneTo={buildNodePath('a11')}
      connectTo={buildNodePath('a11')}
    />
  );
  const linkedin = (
    <Source
      logo="in"
      title="LinkedIn"
      done={read('linkedin')}
      doneTo={buildNodePath('a03')}
      connectTo={buildNodePath('a03')}
    />
  );
  const [first, last] = importOrder(
    hhOffered(load.state === 'ready' ? load.data : null) ? hh : null,
    linkedin,
  );
  return (
    <section className="card" aria-labelledby="mx-src">
      <h2 id="mx-src" className="q-title">
        {t('Откуда опыт')}
      </h2>
      <ul className="srcs">
        {first}
        <Source
          logo={<Icon name="file" />}
          title={t('Файл резюме')}
          done={view.reader ? t('прочитан') : null}
          doneTo={buildNodePath('p06')}
          connectTo={buildNodePath('p04')}
        />
        {last}
      </ul>
      <Link className="btn is-quiet" to={buildNodePath('p04')}>
        <Icon name="upload" />
        {t('Загрузить другой файл')}
      </Link>
    </section>
  );
}

export function DesktopAside({
  view,
  draft,
  terms,
}: ResumesProps & { readonly view: ResumeStudioView }) {
  return (
    <div>
      <Resumes draft={draft} terms={terms} />
      <Sources view={view} />
    </div>
  );
}
