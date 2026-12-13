import { SkillCaseFacts } from './SkillCaseFacts';
import { useState } from 'react';
import type {
  RoleSkillAssessmentRun,
  RoleSkillEvaluation,
} from '../../../../server/domain/roleSkillAssessment';
import { criterionLabel } from '../../skills/roleSkillLabels';
import { ActionDock, Button, Icon, Link, StatusLine } from '../kit';
import { useNarrowScreen } from './useNarrowScreen';
import { buildNodePath } from '../routes';
import { SkillAnswerField } from './SkillAnswerField';
import { EVAL_ERROR, type SkillQuestionProps } from './SkillQuestion';
import { AppealField, type SkillResultProps } from './SkillResult';
import {
  acceptedTitle,
  confirmedTitle,
  doneSkillRows,
  profileLine,
  type DoneSkillRow,
  type QuestionPosition,
} from './skillCheckModel';

/** Верх карточки вопроса и результата: навык слева, номер вопроса справа. */
function Head({ position }: { readonly position: QuestionPosition }) {
  return (
    <div className="sk-head">
      <span>{position.label}</span>
      <span className="num">
        Вопрос {position.number} из {position.total}
      </span>
    </div>
  );
}

function Progress({ position }: { readonly position: QuestionPosition }) {
  return (
    <div
      className="sk-qbar"
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={position.total}
      aria-valuenow={position.number}
      aria-label={`Вопрос ${position.number} из ${position.total}`}
    >
      {/* Доли вместо ширины: атрибут style в кабинете запрещён. */}
      {Array.from({ length: position.total }, (_, index) => (
        <span key={index} data-done={index < position.number || undefined} />
      ))}
    </div>
  );
}

type DeskQuestionProps = SkillQuestionProps & {
  readonly position: QuestionPosition;
};

function QuestionActions(props: DeskQuestionProps) {
  return (
    <div className="cr-form-act">
      <Button
        variant="primary"
        busy={props.busy}
        disabled={!props.answer.trim()}
        onClick={props.onSubmit}
      >
        Проверить ответ
      </Button>
      <button className="btn is-quiet" type="button" onClick={props.onLater}>
        Продолжить позже
      </button>
    </div>
  );
}

/** career-skills.html «Вопрос» на 1440: одна карточка с прогрессом (390 — `SkillQuestion`). */
export function SkillQuestionDesk(props: DeskQuestionProps) {
  const { position, criteria, busy } = props;
  return (
    <div className="sk-narrow">
      <section className="cr-card sk-card" aria-labelledby="q-title">
        <Head position={position} />
        <Progress position={position} />
        <h2 className="sk-q" id="q-title">
          {props.title}
        </h2>
        {criteria?.length ? (
          <div>
            <p>Оценим ответ по {criteria.length === 3 ? 'трём пунктам' : 'пунктам'}:</p>
            <ul className="sk-pts">
              {criteria.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        ) : null}
        <SkillAnswerField desk value={props.answer} onChange={props.onChange} disabled={busy} />
        <p className="sk-note">
          <Icon name="lock" />
          Ответ видите только вы. В опыт попадёт только итог проверки.
        </p>
        <QuestionActions {...props} />
        {busy && criteria?.length ? <StatusLine state="wait" text="Оцениваем ответ" /> : null}
        {props.failed ? (
          <StatusLine
            state="err"
            text={EVAL_ERROR}
            action={
              <span className="st-act">
                <Button busy={busy} onClick={props.onRetry}>
                  Повторить
                </Button>
              </span>
            }
          />
        ) : null}
      </section>
      <p className="sk-after">Проверка по желанию. Вакансии и отклики открыты и без неё.</p>
    </div>
  );
}

function Marks({ evaluation }: { readonly evaluation: RoleSkillEvaluation }) {
  return (
    <ul className="sk-crit" aria-label="Результат по критериям">
      {evaluation.criteria.map((item) => (
        <li key={item.criterionId} data-grade={item.grade}>
          <Icon name={item.grade === 'confirmed' ? 'checkc' : 'minus'} />
          <div>
            <b>{criterionLabel(item.criterionId)}</b>
            <span>{item.explanation}</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

type DeskResultProps = SkillResultProps & {
  readonly position: QuestionPosition;
  /** Дальше без подтверждения: навык не добавляется. */
  readonly onSkip: () => void;
  readonly onFinish: () => void;
  /** B851: пересмотр отправлен и ещё без итога. */
  readonly appealPending?: boolean;
  readonly onWithdraw?: () => void;
  /** B851: факты из ответа; без обработчика карточки нет. */
  readonly onFacts?: (factIds: readonly string[]) => void;
};

function ResultMain(props: DeskResultProps & { readonly ask: boolean; readonly skill: string }) {
  return (
    <Button variant="primary" icon="check" busy={props.busy} onClick={props.onNext}>
      {props.ask ? `Подтвердить «${props.skill}»` : 'Следующий вопрос'}
    </Button>
  );
}

/** career-skills.html «Ответ не засчитан»: сначала пройти ещё раз, дальше — тихой кнопкой. */
function MissActions(props: DeskResultProps) {
  return (
    <div className="cr-form-act sk-res sk-miss">
      <button className="btn is-line" type="button" onClick={props.onAgain}>
        Пройти ещё раз
      </button>
      <div className="sk-acts">
        <button className="btn is-quiet" type="button" disabled={props.busy} onClick={props.onNext}>
          Следующий вопрос
        </button>
        <button className="btn is-quiet" type="button" onClick={props.onFinish}>
          Завершить и посмотреть итог
        </button>
      </div>
    </div>
  );
}

function ResultActions(
  props: DeskResultProps & {
    readonly ask: boolean;
    readonly skill: string;
    readonly dock: boolean;
  },
) {
  const { ask, busy } = props;
  if (props.record.evaluation.grade === 'not_confirmed') return <MissActions {...props} />;
  return (
    <div className="cr-form-act sk-res">
      {props.dock ? null : <ResultMain {...props} />}
      <div className="sk-acts">
        {ask ? (
          <button className="btn is-quiet" type="button" disabled={busy} onClick={props.onSkip}>
            Следующий вопрос
          </button>
        ) : null}
        <button className="btn is-quiet" type="button" onClick={props.onFinish}>
          Завершить и посмотреть итог
        </button>
        <button className="btn is-quiet" type="button" onClick={props.onAgain}>
          Пройти ещё раз
        </button>
      </div>
    </div>
  );
}

/** «Не согласны с оценкой?»: «Верно» закрывает блок, «Исправить» открывает поле замечания. */
function Dispute({ busy, onAppeal }: Pick<DeskResultProps, 'busy' | 'onAppeal'>) {
  const [open, setOpen] = useState(false);
  const [fixing, setFixing] = useState(false);
  const close = () => {
    setOpen(false);
    setFixing(false);
  };
  // Отправленное замечание не остаётся в поле: блок закрывается.
  const appeal = async (reason: string) => {
    const done = await onAppeal(reason);
    if (done) close();
    return done;
  };
  return (
    <details className="sk-fold" open={open}>
      <summary
        onClick={(event) => {
          event.preventDefault();
          if (open) close();
          else setOpen(true);
        }}
      >
        Не согласны с оценкой?
        <Icon name="down" />
      </summary>
      {open ? (
        <>
          <div className="sk-fb">
            <span>Оценка верна?</span>
            <button className="chip" type="button" aria-pressed={false} onClick={close}>
              Верно
            </button>
            <button
              className="chip"
              type="button"
              aria-pressed={fixing}
              onClick={() => setFixing(true)}
            >
              Исправить
            </button>
          </div>
          {fixing ? <AppealField busy={busy} onSend={appeal} /> : null}
        </>
      ) : null}
    </details>
  );
}

/** career-skills.html «Отправлено на пересмотр»: строка с «Отозвать», пока итога нет. */
function AppealSent({ onWithdraw }: { readonly onWithdraw?: () => void }) {
  return (
    <div className="sk-toast">
      <span role="status">Ответ отправлен на пересмотр. Итог придёт сюда</span>
      <button className="btn is-quiet" type="button" onClick={onWithdraw}>
        Отозвать
      </button>
    </div>
  );
}

/** career-skills.html «Результат ответа»: главное действие подтверждает навык по имени. */
export function SkillResultDesk(props: DeskResultProps) {
  const { record, position, busy } = props;
  const narrow = useNarrowScreen();
  const skill = record.assessmentCase.skillName;
  // Принятый и неподтверждённый итог подтверждать нечего (B734).
  const ask =
    record.decision !== 'accepted' && Boolean(profileLine(skill, record.evaluation.grade));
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
          <StatusLine state="err" text="Не отправилось. Попробуйте ещё раз." />
        ) : null}
        <ResultActions {...props} ask={ask} skill={skill} dock={narrow} />
        {props.appealPending ? null : <Dispute busy={busy} onAppeal={props.onAppeal} />}
      </section>
      {record.profileFacts?.status === 'pending' && props.onFacts ? (
        <SkillCaseFacts
          facts={record.profileFacts}
          busy={busy}
          failed={props.failed}
          onSend={props.onFacts}
        />
      ) : null}
      {/* 390 (макет): главная кнопка закреплена внизу. */}
      {narrow && record.evaluation.grade !== 'not_confirmed' ? (
        <ActionDock kind="commit" primary={<ResultMain {...props} ask={ask} skill={skill} />} />
      ) : null}
    </div>
  );
}

function SkillRows({
  rows,
  onCheck,
}: {
  readonly rows: readonly DoneSkillRow[];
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
          {row.earned ? <span className="pill sk-pill">подтверждено</span> : null}
          {row.checkCaseId ? (
            <button
              className="btn is-quiet"
              type="button"
              aria-label={`Проверить «${row.name}»`}
              onClick={() => onCheck(row.checkCaseId!)}
            >
              Проверить
              <Icon name="right" className="sk-row-go" />
            </button>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

/** career-skills.html «Итог»: сколько подтверждено и навыки роли списком. */
export function SkillDoneDesk({
  run,
  onCheck,
}: {
  readonly run: RoleSkillAssessmentRun;
  readonly onCheck: (caseId: string) => void;
}) {
  const confirmed = run.readiness.confirmedCount;
  const rows = doneSkillRows(run);
  const narrow = useNarrowScreen();
  const roles = (
    <Link className={narrow ? 'btn is-primary' : 'btn is-primary is-lg'} to={buildNodePath('s09')}>
      К ролям
    </Link>
  );
  return (
    <div className="sk-narrow">
      <section className="cr-card cr-next" aria-labelledby="sk-title">
        {run.status === 'complete' ? <p className="cr-kicker">Проверка роли пройдена</p> : null}
        <h2 className="cr-h-xl" id="sk-title">
          {confirmedTitle(confirmed, run.skills.length)}
        </h2>
        {confirmed > 0 ? <p className="cr-sum">Навыки видны работодателям в резюме.</p> : null}
        <div className="cr-form-act">
          {narrow ? null : roles}
          <Link className="btn is-quiet" to={buildNodePath('s07')}>
            Вакансии
          </Link>
        </div>
        {/* 390 (макет): «К ролям» закреплена внизу. */}
        {narrow ? <ActionDock kind="commit" primary={roles} /> : null}
      </section>
      <section className="cr-card" aria-labelledby="sk-list">
        <div className="cr-sec-h">
          <h2 id="sk-list">Навыки роли · {rows.length}</h2>
        </div>
        <SkillRows rows={rows} onCheck={onCheck} />
      </section>
    </div>
  );
}
