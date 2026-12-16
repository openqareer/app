import { t } from '../../../../shared/i18n/t';
import type { ReactNode } from 'react';
import type { ResumeDraft, ResumeExperienceInput } from '../../resume/resumeTypes';
import { Icon, Link } from '../kit';
import { buildNodePath } from '../routes';
import { NEW_ENTRY_ID } from './newExperience';
import { jobRow, recordRows, type JobRow } from './profileModel';
import './place-page.css';

/** Другое место работы коротко: название, компания и годы, результаты. */
function OtherPlace({ job, footer }: { readonly job: JobRow; readonly footer?: ReactNode }) {
  return (
    <div className="exp">
      <div className="exp-h">
        <div className="grow">
          <b>{job.title}</b>
          <span>
            {[job.employer && t('«{employer}»', { employer: job.employer }), job.period].filter(Boolean).join(' · ')}
          </span>
        </div>
        <Link className="btn is-quiet" to={job.editPath}>
          {t('Изменить')}
        </Link>
      </div>
      {job.results.length > 0 ? (
        <dl className="dl">
          <div>
            <dt>{t('Результаты')}</dt>
            <dd>{job.results[0]}</dd>
          </div>
        </dl>
      ) : null}
      {footer}
    </div>
  );
}

export function EducationCard({ draft }: { readonly draft: ResumeDraft }) {
  const rows = recordRows(draft).education;
  if (rows.length === 0) return null;
  return (
    <section className="card" aria-labelledby="edu-t">
      <div className="sec-h">
        <h2 id="edu-t">{t('Образование · {count}', { count: rows.length })}</h2>
      </div>
      {rows.map((row) => (
        <div className="row-line" key={row.id}>
          <div className="grow">
            <b>{row.title}</b>
            {row.sub ? <span className="s">{row.sub}</span> : null}
          </div>
          {row.href ? (
            <Link className="btn is-quiet" to={row.href}>
              {t('Изменить')}
            </Link>
          ) : null}
        </div>
      ))}
    </section>
  );
}

/** Остальные места работы коротко и «Добавить место работы» (g09, 390 и 1440). */
export function OtherPlaces({
  draft,
  statements,
  editId,
}: {
  readonly draft: ResumeDraft;
  readonly statements: ReadonlyMap<string, string>;
  readonly editId: string;
}) {
  const others = draft.experience.filter((entry: ResumeExperienceInput) => entry.id !== editId);
  const add = (
    <Link className="btn is-quiet add-l" to={buildNodePath('p07', { entryId: NEW_ENTRY_ID })}>
      <Icon name="plus" />
      {t('Добавить место работы')}
    </Link>
  );
  if (others.length === 0) return add;
  return (
    <>
      {others.map((entry, index) => (
        <OtherPlace
          key={entry.id}
          job={jobRow(entry, statements)}
          footer={index === others.length - 1 ? add : null}
        />
      ))}
    </>
  );
}
