import { pluralRu } from '../../../../shared/pluralRu';
import type { ResumeDraft, ResumeStudioView } from '../../resume/resumeTypes';
import { Icon, Link } from '../kit';
import { buildNodePath } from '../routes';
import { desktopTotalYears } from './desktopModel';
import { PlaceEdit, PlaceNew } from './DesktopPlaceForm';
import { NEW_ENTRY_ID } from './newExperience';
import { jobRow, recordRows, statementsOf, type JobRow, type RecordRow } from './profileModel';

interface Props {
  readonly view: ResumeStudioView;
  readonly draft: ResumeDraft;
  /** Правится это место; `NEW_ENTRY_ID` — новое. */
  readonly editId: string;
}

function PlaceRow({ job }: { readonly job: JobRow }) {
  return (
    <li className="pp-row">
      <div className="pp-head">
        <div className="grow">
          <b>{job.title}</b>
          <span className="s">{[job.employer, job.period].filter(Boolean).join(' · ')}</span>
        </div>
        <Link
          className="btn is-quiet"
          to={job.editPath}
          aria-label={`Изменить запись: ${job.employer || job.title}`}
        >
          Изменить
        </Link>
      </div>
      {job.results.length > 0 ? (
        <div className="pp-res">
          <span className="s">Результаты</span>
          <p>{job.results.join(' · ')}</p>
        </div>
      ) : null}
    </li>
  );
}

function EducationRow({ row }: { readonly row: RecordRow }) {
  return (
    <li className="pp-row">
      <div className="pp-head">
        <div className="grow">
          <b>{row.title}</b>
          <span className="s">{row.sub}</span>
        </div>
        {row.href ? (
          <Link className="btn is-quiet" to={row.href} aria-label={`Изменить запись: ${row.title}`}>
            Изменить
          </Link>
        ) : null}
      </div>
    </li>
  );
}

function Missing() {
  return (
    <>
      <p className="mx-miss">Такой записи в профиле нет</p>
      <Link className="btn is-quiet" to={buildNodePath('s01')}>
        Открыть профиль
      </Link>
    </>
  );
}

/**
 * p07 на 1440 (макет g09): вкладка «Мой опыт» с одной карточкой «Опыт», где правится место,
 * остальные места — строками, и карточка «Образование».
 */
export function DesktopPlacePage({ view, draft, editId }: Props) {
  const statements = statementsOf(view);
  const places = pluralRu(draft.experience.length, ['место работы', 'места работы', 'мест работы']);
  const education = recordRows(draft).education;
  const known = editId === NEW_ENTRY_ID || draft.experience.some((entry) => entry.id === editId);
  return (
    <>
      <section className="card" aria-labelledby="mx-exp">
        <div className="sec-h">
          <h2 id="mx-exp">Опыт</h2>
          <span className="num">{`${desktopTotalYears(draft.experience, new Date())} · ${places}`}</span>
        </div>
        {editId === NEW_ENTRY_ID ? <PlaceNew /> : null}
        {known ? null : <Missing />}
        <ul className="pp-list">
          {draft.experience.map((entry) =>
            entry.id === editId ? (
              <li key={entry.id}>
                <PlaceEdit entry={entry} statements={statements} />
              </li>
            ) : (
              <PlaceRow key={entry.id} job={jobRow(entry, statements)} />
            ),
          )}
        </ul>
        <Link className="btn is-quiet mx-add" to={buildNodePath('p07', { entryId: NEW_ENTRY_ID })}>
          <Icon name="plus" />
          Добавить место работы
        </Link>
      </section>
      {education.length > 0 ? (
        <section className="card" aria-labelledby="mx-edu">
          <div className="sec-h">
            <h2 id="mx-edu">{`Образование · ${education.length}`}</h2>
          </div>
          <ul className="pp-list">
            {education.map((row) => (
              <EducationRow key={row.id} row={row} />
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
