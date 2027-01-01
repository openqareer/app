import { placeLabel } from '../../i18n/placeLabel';
import { t } from '../../../../shared/i18n/t';
import { rich } from '../../i18n/rich';
import type { ReactNode } from 'react';
import { getRoleHypotheses } from '../../coach/coachApi';
import { getResumeStudio } from '../../resume/resumeApi';
import type { ResumeDraft } from '../../resume/resumeTypes';
import { loadConditions } from '../career/conditionsApi';
import { useNarrowScreen } from '../career/useNarrowScreen';
import { Icon, Link } from '../kit';
import { buildNodePath } from '../routes';
import { useLoad } from './useLoad';
import { experienceTags } from './wide/wideModel';

const SKILLS_SHOWN = 3;
const readDraft = () => getResumeStudio().then((view) => view.draft);

function Step({
  title,
  state,
  children,
}: {
  readonly title: string;
  readonly state?: string;
  readonly children: ReactNode;
}) {
  return (
    <li className="is-ok">
      <span className="st-dot">
        <Icon name="check" />
      </span>
      <div>
        <div className="st-step-t">{title}</div>
        {children}
      </div>
      <span className="st-step-s">{state}</span>
    </li>
  );
}

function Tags({ shown, total }: { readonly shown: readonly string[]; readonly total: number }) {
  const left = total - shown.length;
  return (
    <ul className="st-tags">
      {shown.map((tag) => (
        <li className="tag" key={tag}>
          {tag}
        </li>
      ))}
      {left > 0 ? <li className="tag">{t('ещё {left}', { left })}</li> : null}
    </ul>
  );
}

/** g03: что прочитано из резюме. Пустые разделы не показываем. */
function Read({
  draft,
  searchLocations,
}: {
  readonly draft: ResumeDraft;
  readonly searchLocations: readonly string[];
}) {
  const places = draft.experience.length;
  const skills = (draft.skills ?? []).map((skill) => skill.name);
  const where = whereOf(draft, searchLocations);
  return (
    <ol className="st-steps">
      {places > 0 ? (
        <Step
          title={t('Места работы')}
          state={t('{places, plural, one {# место} few {# места} many {# мест} other {# места}}', {
            places,
          })}
        >
          <Tags shown={experienceTags(draft, new Date())} total={places} />
        </Step>
      ) : null}
      {skills.length > 0 ? (
        <Step
          title={t('Навыки и образование')}
          state={t(
            '{count, plural, one {# навык} few {# навыка} many {# навыков} other {# навыка}}',
            { count: skills.length },
          )}
        >
          <Tags shown={skills.slice(0, SKILLS_SHOWN)} total={skills.length} />
        </Step>
      ) : null}
      {where ? (
        <Step title={t('Где ищете работу')}>
          <div className="st-step-s">{where}</div>
        </Step>
      ) : null}
    </ol>
  );
}

/** Нет города в резюме — показываем ответ кандидата из вопроса o03. */
const whereOf = (draft: ResumeDraft, searchLocations: readonly string[]) =>
  placeLabel(draft.candidate.contact?.location?.trim() || searchLocations.join(', '));

/** g03 на 390: числа плитками и город строкой вместо списка шагов. */
function ReadTiles({
  draft,
  searchLocations,
  onFinish,
}: {
  readonly draft: ResumeDraft;
  readonly searchLocations: readonly string[];
  readonly onFinish: () => void;
}) {
  const tiles = [
    { label: t('Места работы'), value: draft.experience.length },
    { label: t('Навыки и образование'), value: draft.skills?.length ?? 0 },
  ].filter((tile) => tile.value > 0);
  const where = whereOf(draft, searchLocations);
  return (
    <>
      <div className="st-tiles">
        {tiles.map((tile) => (
          <Link className="st-tile" key={tile.label} to={buildNodePath('p04')} onClick={onFinish}>
            <b>{tile.value}</b>
            <span>{tile.label}</span>
          </Link>
        ))}
      </div>
      {where ? (
        <p className="st-where">
          <Icon name="pin" />
          <span>
            {rich(t('Где ищете работу: <b>{where}</b>', { where }), { b: (text) => <b>{text}</b> })}
          </span>
        </p>
      ) : null}
    </>
  );
}

interface HeadProps {
  readonly title: string;
  readonly found: string;
}

function Head({ title, found }: HeadProps) {
  return (
    <>
      <h2 id="st-next-t">{title}</h2>
      <p>{found}</p>
    </>
  );
}

/** g03 на 390: значок слева от заголовка и пояснения. */
function PhoneHead(props: HeadProps) {
  return (
    <div className="st-head">
      <span className="st-head-i">
        <Icon name="file" />
      </span>
      <div>
        <Head {...props} />
      </div>
    </div>
  );
}

/** Есть ли роль, по которой уже собран подбор; `reading` — ответа ещё нет. */
export type SearchRole = 'reading' | 'found' | 'none';

interface Action {
  readonly label: string;
  readonly to: string;
}

/** Роль есть — сразу к вакансиям; роли нет — прежний путь через выбор роли. */
function doneActions(found: boolean, noPlaces: boolean): readonly [Action, Action] {
  const roles = buildNodePath('s10');
  if (found) {
    return [
      { label: t('Смотреть вакансии'), to: buildNodePath('s07') },
      { label: t('Показать роли'), to: roles },
    ];
  }
  return noPlaces
    ? [
        { label: t('Выбрать роль'), to: roles },
        { label: t('Открыть профиль'), to: buildNodePath('s01') },
      ]
    : [
        { label: t('Показать роли'), to: roles },
        { label: t('Проверить опыт'), to: buildNodePath('p04') },
      ];
}

interface DoneStepProps {
  readonly searchRole: SearchRole;
  readonly onFinish: () => void;
}

export function DoneStep({ searchRole, onFinish }: DoneStepProps) {
  const narrow = useNarrowScreen();
  const draft = useLoad(readDraft);
  const roles = useLoad(getRoleHypotheses);
  const conditions = useLoad(loadConditions);
  const count = roles.state === 'ready' ? roles.data.length : 0;
  const searchLocations =
    conditions.state === 'ready' ? conditions.data.conditions.geography.selected : [];
  const found =
    count > 0
      ? t(
          'По нему нашли {count, plural, one {# роль} few {# роли} many {# ролей} other {# роли}}, где вы подходите лучше всего, с зарплатой и вакансиями.',
          { count },
        )
      : t('По нему найдём роли, где вы подходите лучше всего, с зарплатой и вакансиями.');
  const read = draft.state === 'ready' ? draft.data : null;
  // B877: у резюме без мест работы нет «вашего опыта» — дальше роль и профиль.
  const noPlaces = read !== null && read.experience.length === 0;
  const [main, second] = doneActions(searchRole === 'found', noPlaces);
  const head = { title: noPlaces ? t('Резюме прочитано') : t('Ваш опыт из резюме'), found };
  return (
    <section className="st-card st-next st-done" aria-labelledby="st-next-t" aria-live="polite">
      {narrow ? <PhoneHead {...head} /> : <Head {...head} />}
      {read && narrow ? (
        <ReadTiles draft={read} searchLocations={searchLocations} onFinish={onFinish} />
      ) : null}
      {read && !narrow ? <Read draft={read} searchLocations={searchLocations} /> : null}
      <div className="st-act">
        {searchRole === 'reading' ? null : (
          <>
            <Link className="btn is-primary" to={main.to} onClick={onFinish}>
              {main.label}
            </Link>
            <Link className="btn is-quiet" to={second.to} onClick={onFinish}>
              {second.label}
              {narrow ? <Icon name="right" /> : null}
            </Link>
          </>
        )}
      </div>
    </section>
  );
}
