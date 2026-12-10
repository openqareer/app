import type { ResumeDraft, ResumeExperienceInput } from '../../resume/resumeTypes';
import { Icon, Link } from '../kit';
import { buildNodePath } from '../routes';
import { desktopTotalYears } from './desktopModel';
import { PlaceEdit } from './DesktopPlaceForm';
import { NEW_ENTRY_ID } from './newExperience';
import { jobRow, recordRows, type JobRow } from './profileModel';
import './place-page.css';

interface Props {
  readonly draft: ResumeDraft;
  readonly statements: ReadonlyMap<string, string>;
  /** Правится это место работы. */
  readonly editId: string;
}

/** Другое место работы коротко: название, компания и годы, результаты. */
function OtherPlace({ job }: { readonly job: JobRow }) {
  return (
    <div className="exp">
      <div className="exp-h">
        <div className="grow">
          <b>{job.title}</b>
          <span>
            {[job.employer && `«${job.employer}»`, job.period].filter(Boolean).join(' · ')}
          </span>
        </div>
        <Link className="btn is-quiet" to={job.editPath}>
          Изменить
        </Link>
      </div>
      {job.results.length > 0 ? (
        <dl className="dl">
          <div>
            <dt>Результаты</dt>
            {job.results.map((result) => (
              <dd key={result}>{result}</dd>
            ))}
          </div>
        </dl>
      ) : null}
    </div>
  );
}

function EducationCard({ draft }: { readonly draft: ResumeDraft }) {
  const rows = recordRows(draft).education;
  if (rows.length === 0) return null;
  return (
    <section className="card" aria-labelledby="edu-t">
      <div className="sec-h">
        <h2 id="edu-t">{`Образование · ${rows.length}`}</h2>
      </div>
      {rows.map((row) => (
        <div className="row-line" key={row.id}>
          <div className="grow">
            <b>{row.title}</b>
            {row.sub ? <span className="s">{row.sub}</span> : null}
          </div>
          {row.href ? (
            <Link className="btn is-quiet" to={row.href}>
              Изменить
            </Link>
          ) : null}
        </div>
      ))}
    </section>
  );
}

/** s01 на 1440, правка места работы (макет g09): форма в карточке «Опыт», остальные места и учёба под ней. */
export function DesktopPlacePage({ draft, statements, editId }: Props) {
  const edited = draft.experience.find((entry) => entry.id === editId);
  if (!edited) return null;
  const others = draft.experience.filter((entry: ResumeExperienceInput) => entry.id !== editId);
  return (
    <>
      <section className="card" aria-labelledby="mx-exp">
        <div className="sec-h">
          <h2 id="mx-exp">Опыт</h2>
          <span className="num">{desktopTotalYears(draft.experience, new Date())}</span>
        </div>
        <PlaceEdit entry={edited} statements={statements} />
        {others.map((entry) => (
          <OtherPlace key={entry.id} job={jobRow(entry, statements)} />
        ))}
        <Link className="btn is-quiet add-l" to={buildNodePath('p07', { entryId: NEW_ENTRY_ID })}>
          <Icon name="plus" />
          Добавить место работы
        </Link>
      </section>
      <EducationCard draft={draft} />
    </>
  );
}
