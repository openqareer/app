import { t } from '../../../../shared/i18n/t';
import { useState } from 'react';
import type { ResumeDraft, ResumeStudioView } from '../../resume/resumeTypes';
import { Icon, Link } from '../kit';
import { buildNodePath } from '../routes';
import { MobileGroup } from './MobileCells';
import { NEW_ENTRY_ID } from './newExperience';
import { nextQuestion } from './partTwoModel';
import { cloudSkills, jobYears, totalYears } from './profileMobileModel';
import { jobRow, teamLineOf, draftStatementsOf, type JobRow } from './profileModel';
import { SkillChips } from './ProfileSections';

interface JobProps {
  readonly job: JobRow;
  readonly years: string;
  readonly first: boolean;
  /** Вопрос о пропуске этого места: ведёт на экран одного вопроса. */
  readonly gap: boolean;
}

/** Место работы в ленте: свёрнуто до должности, нынешнее раскрыто. */
function TimelineJob({ job, years, first, gap }: JobProps) {
  const teamLine = teamLineOf(job);
  const bullets = teamLine ? [...job.results, teamLine] : job.results;
  return (
    <li className={first ? 'pf-m-tl is-now' : 'pf-m-tl'}>
      <details open={first}>
        <summary>
          {years ? <span className="pf-m-years num">{years}</span> : null}
          <b>{job.title}</b>
          {job.employer ? <span className="pf-m-co">{job.employer}</span> : null}
        </summary>
        <div className="pf-m-tl-b">
          {bullets.length > 0 ? (
            <ul>
              {bullets.map((text) => (
                <li key={text}>{text}</li>
              ))}
            </ul>
          ) : null}
          {gap ? (
            <Link className="pf-m-gap" to={buildNodePath('p09')}>
              <Icon name="question" />
              {t('Не указан размер команды')}
            </Link>
          ) : null}
          {job.stack ? <p>{t('Стек: {stack}', { stack: job.stack })}</p> : null}
          <div>
            <Link
              className="pf-m-link"
              to={job.editPath}
              aria-label={t('Изменить запись: {place}', { place: job.employer || job.title })}
            >
              {t('Изменить')}
            </Link>
          </div>
        </div>
      </details>
    </li>
  );
}

interface ExperienceProps {
  readonly view: ResumeStudioView;
  readonly draft: ResumeDraft;
}

export function MobileExperience({ view, draft }: ExperienceProps) {
  const statements = draftStatementsOf(view);
  const question = nextQuestion(draft);
  const now = new Date();
  return (
    <MobileGroup title={t('Опыт')} value={totalYears(draft.experience, now)}>
      <div className="pf-m-card" id="sec-exp">
        <ol className="pf-m-tls">
          {draft.experience.map((entry, index) => (
            <TimelineJob
              key={entry.id}
              job={jobRow(entry, statements)}
              years={jobYears(entry, now)}
              first={index === 0}
              gap={question?.entryId === entry.id}
            />
          ))}
        </ol>
        <Link className="pf-m-link" to={buildNodePath('p07', { entryId: NEW_ENTRY_ID })}>
          <Icon name="plus" />
          {t('Добавить место работы')}
        </Link>
      </div>
    </MobileGroup>
  );
}

/** Навыки облаком: что помещается в строку и «ещё N», раскрытые — с удалением и добавлением. */
export function MobileSkills({ draft }: { readonly draft: ResumeDraft }) {
  const names = (draft.skills ?? []).map((skill) => skill.name.trim()).filter(Boolean);
  const [open, setOpen] = useState(false);
  const { shown, rest } = cloudSkills(names);
  return (
    <MobileGroup title={t('Навыки')}>
      <div className="pf-m-card" id="sec-skills">
        {open || names.length === 0 ? (
          <SkillChips names={names} />
        ) : (
          <div className="pf-m-cloud">
            {shown.map((name) => (
              <span className="pf-m-chip" key={name}>
                {name}
              </span>
            ))}
            {rest > 0 ? (
              <button type="button" className="pf-m-chip is-more" onClick={() => setOpen(true)}>
                {t('ещё {rest}', { rest })}
              </button>
            ) : null}
          </div>
        )}
        {open || names.length === 0 ? null : (
          <button type="button" className="pf-m-link" onClick={() => setOpen(true)}>
            <Icon name="edit" />
            {t('Изменить навыки')}
          </button>
        )}
      </div>
    </MobileGroup>
  );
}
