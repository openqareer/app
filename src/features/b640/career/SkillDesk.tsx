import { t } from '../../../../shared/i18n/t';
import type { RoleSkillAssessmentRun } from '../../../../server/domain/roleSkillAssessment';
import { Button, Icon, Link, StatusLine } from '../kit';
import { buildNodePath } from '../routes';
import { SkillAnswerField } from './SkillAnswerField';
import { EVAL_ERROR, type SkillQuestionProps } from './SkillQuestion';
import {
  AppealSent,
  Dispute,
  Head,
  Marks,
  ResultFacts,
  type SkillResultProps,
} from './SkillResult';
import {
  acceptedTitle,
  canConfirm,
  confirmedTitle,
  doneSkillRows,
  type DoneSkillRow,
  type QuestionPosition,
} from './skillCheckModel';

function Progress({ position }: { readonly position: QuestionPosition }) {
  return (
    <div
      className="sk-qbar"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={position.total}
      aria-valuenow={position.number}
      aria-label={t('Вопрос {number} из {total}', {
        number: position.number,
        total: position.total,
      })}
    >
      {/* Доли вместо ширины: атрибут style в кабинете запрещён. */}
      {Array.from({ length: position.total }, (_, index) => (
        <span key={index} data-done={index < position.number || undefined} />
      ))}
    </div>
  );
}

function QuestionActions(props: SkillQuestionProps) {
  return (
    <div className="cr-form-act">
      <Button
        variant="primary"
        busy={props.busy}
        disabled={!props.answer.trim()}
        onClick={props.onSubmit}
      >
        {t('Проверить ответ')}
      </Button>
      <button className="btn is-quiet" type="button" onClick={props.onLater}>
        {t('Продолжить позже')}
      </button>
    </div>
  );
}

/** По чему оценивается ответ кейса. */
function Points({ criteria }: { readonly criteria: readonly string[] }) {
  return (
    <div>
      <p>
        {criteria.length === 3 ? t('Оценим ответ по трём пунктам:') : t('Оценим ответ по пунктам:')}
      </p>
      <ul className="sk-pts">
        {criteria.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}

/** career-skills.html «Вопрос» на 1440: одна карточка с прогрессом (390 — `SkillQuestion`). */
export function SkillQuestionDesk(props: SkillQuestionProps) {
  const { position, criteria, busy } = props;
  return (
    <div className="sk-narrow">
      <section className="cr-card sk-card" aria-labelledby="q-title">
        <Head position={position} />
        <Progress position={position} />
        <h2 className="sk-q" id="q-title">
          {props.title}
        </h2>
        {criteria?.length ? <Points criteria={criteria} /> : null}
        <SkillAnswerField desk value={props.answer} onChange={props.onChange} disabled={busy} />
        <p className="sk-note">
          <Icon name="lock" />
          {t('Ответ видите только вы. В опыт попадёт только итог проверки.')}
        </p>
        <QuestionActions {...props} />
        {busy && criteria?.length ? <StatusLine state="wait" text={t('Оцениваем ответ')} /> : null}
        {props.failed ? (
          <StatusLine
            state="err"
            text={EVAL_ERROR}
            action={
              <span className="st-act">
                <button
                  className="btn is-line"
                  type="button"
                  disabled={busy}
                  onClick={props.onRetry}
                >
                  {t('Повторить')}
                </button>
              </span>
            }
          />
        ) : null}
      </section>
      <p className="sk-after">{t('Проверка по желанию. Вакансии и отклики открыты и без неё.')}</p>
    </div>
  );
}

/** career-skills.html «Ответ не засчитан»: сначала пройти ещё раз, дальше — тихой кнопкой. */
function MissActions(props: SkillResultProps) {
  return (
    <div className="cr-form-act sk-res sk-miss">
      <button className="btn is-line" type="button" onClick={props.onAgain}>
        {t('Пройти ещё раз')}
      </button>
      <div className="sk-acts">
        <button className="btn is-quiet" type="button" disabled={props.busy} onClick={props.onNext}>
          {t('Следующий вопрос')}
        </button>
        <button className="btn is-quiet" type="button" onClick={props.onFinish}>
          {t('Завершить и посмотреть итог')}
        </button>
      </div>
    </div>
  );
}

function ResultActions(
  props: SkillResultProps & { readonly ask: boolean; readonly skill: string },
) {
  const { ask, busy } = props;
  if (props.record.evaluation.grade === 'not_confirmed') return <MissActions {...props} />;
  return (
    <div className="cr-form-act sk-res">
      <Button variant="primary" icon="check" busy={busy} onClick={props.onNext}>
        {ask ? t('Подтвердить «{skill}»', { skill: props.skill }) : t('Следующий вопрос')}
      </Button>
      <div className="sk-acts">
        {ask ? (
          <button className="btn is-quiet" type="button" disabled={busy} onClick={props.onSkip}>
            {t('Следующий вопрос')}
          </button>
        ) : null}
        <button className="btn is-quiet" type="button" onClick={props.onFinish}>
          {t('Завершить и посмотреть итог')}
        </button>
        <button className="btn is-quiet" type="button" onClick={props.onAgain}>
          {t('Пройти ещё раз')}
        </button>
      </div>
    </div>
  );
}

/** career-skills.html «Результат ответа»: главное действие подтверждает навык по имени. */
export function SkillResultDesk(props: SkillResultProps) {
  const { record, position, busy } = props;
  const skill = record.assessmentCase.skillName;
  // Принятый и неподтверждённый итог подтверждать нечего (B734).
  const ask = canConfirm(record);
  return (
    <div className="sk-narrow">
      {props.appealPending ? <AppealSent onWithdraw={props.onWithdraw} /> : null}
      <section className="cr-card sk-card" aria-labelledby="q-title">
        <Head position={position} />
        <h2 className="sk-q" id="q-title">
          {acceptedTitle(record.evaluation)}
        </h2>
        <Marks evaluation={record.evaluation} />
        {props.failed ? (
          <StatusLine state="err" text={t('Не отправилось. Попробуйте ещё раз.')} />
        ) : null}
        <ResultActions {...props} ask={ask} skill={skill} />
        {props.appealPending ? null : <Dispute busy={busy} onAppeal={props.onAppeal} />}
      </section>
      <ResultFacts {...props} />
    </div>
  );
}

function SkillRows({
  rows,
  compact,
  onCheck,
}: {
  readonly rows: readonly DoneSkillRow[];
  /** 390: «Проверить» стрелкой, название действия остаётся в подписи кнопки. */
  readonly compact?: boolean;
  readonly onCheck: (caseId: string) => void;
}) {
  return (
    <ul className="sk-rows">
      {rows.map((row) => (
        <li key={row.id}>
          <div>
            <b>{row.name}</b>
            <span>{row.sub}</span>
          </div>
          {row.earned ? <span className="pill sk-pill">{t('подтверждено')}</span> : null}
          {row.checkCaseId ? (
            <button
              className="btn is-quiet"
              type="button"
              aria-label={t('Проверить «{name}»', { name: row.name })}
              onClick={() => onCheck(row.checkCaseId!)}
            >
              {compact ? <Icon name="right" /> : t('Проверить')}
            </button>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/** «К ролям»: на 390 кнопка закреплена над меню. */
function BackToRoles({ docked }: { readonly docked?: boolean }) {
  const link = (
    <Link className="btn is-primary is-lg" to={buildNodePath('s09')}>
      {t('К ролям')}
    </Link>
  );
  return docked ? <div className="skm-dock">{link}</div> : link;
}

/** career-skills.html «Итог» (обе ширины): сколько подтверждено и навыки роли списком. */
export function SkillDoneDesk({
  run,
  compact,
  onCheck,
}: {
  readonly run: RoleSkillAssessmentRun;
  readonly compact?: boolean;
  readonly onCheck: (caseId: string) => void;
}) {
  const confirmed = run.readiness.confirmedCount;
  const rows = doneSkillRows(run);
  return (
    <div className="sk-narrow">
      <section className="cr-card cr-next" aria-labelledby="sk-title">
        {run.status === 'complete' ? (
          <p className="cr-kicker">{t('Проверка роли пройдена')}</p>
        ) : null}
        <h2 className="cr-h-xl" id="sk-title">
          {confirmedTitle(confirmed, run.skills.length)}
        </h2>
        {confirmed > 0 ? (
          <p className="cr-sum">{t('Навыки видны работодателям в резюме.')}</p>
        ) : null}
        <div className="cr-form-act">
          <BackToRoles docked={compact} />
          <Link className="btn is-quiet" to={buildNodePath('s07')}>
            {t('Вакансии')}
          </Link>
        </div>
      </section>
      <section className="cr-card" aria-labelledby="sk-list">
        <div className="cr-sec-h">
          <h2 id="sk-list">{t('Навыки роли · {count}', { count: rows.length })}</h2>
        </div>
        <SkillRows rows={rows} compact={compact} onCheck={onCheck} />
      </section>
    </div>
  );
}
