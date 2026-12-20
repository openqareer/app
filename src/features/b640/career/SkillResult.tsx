import { t } from '../../../../shared/i18n/t';
import { useId, useState } from 'react';
import type {
  RoleSkillAssessmentRun,
  RoleSkillEvaluation,
} from '../../../../server/domain/roleSkillAssessment';
import { criterionLabel } from '../../skills/roleSkillLabels';
import { Button, Icon, StatusLine } from '../kit';
import { SkillCaseFacts } from './SkillCaseFacts';
import {
  acceptedTitle,
  canConfirm,
  missedLine,
  notCountedTitle,
  type QuestionPosition,
} from './skillCheckModel';

type RunCase = RoleSkillAssessmentRun['cases'][number];

export interface SkillResultProps {
  readonly position: QuestionPosition;
  readonly record: RunCase & { readonly evaluation: RoleSkillEvaluation };
  readonly busy: boolean;
  readonly failed: boolean;
  readonly onNext: () => void;
  readonly onAgain: () => void;
  readonly onAppeal: (reason: string) => Promise<boolean>;
  /** Дальше без подтверждения: навык не добавляется. */
  readonly onSkip: () => void;
  readonly onFinish: () => void;
  /** B851: пересмотр отправлен и ещё без итога. */
  readonly appealPending?: boolean;
  readonly onWithdraw?: () => void;
  /** B851: факты из ответа; без обработчика карточки нет. */
  readonly onFacts?: (factIds: readonly string[]) => void;
}

const SEND_ERROR = t('Не отправилось. Попробуйте ещё раз.');

/** Верх карточки вопроса и результата: навык слева, номер вопроса справа. */
export function Head({ position }: { readonly position: QuestionPosition }) {
  return (
    <div className="sk-head">
      <span>{position.label}</span>
      <span className="num">
        {t('Вопрос {number} из {total}', { number: position.number, total: position.total })}
      </span>
    </div>
  );
}

export function Marks({ evaluation }: { readonly evaluation: RoleSkillEvaluation }) {
  return (
    <ul className="sk-crit" aria-label={t('Результат по критериям')}>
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

function AppealField(props: {
  readonly busy: boolean;
  readonly onSend: (reason: string) => Promise<boolean>;
}) {
  const id = useId();
  const [reason, setReason] = useState('');
  return (
    <div className="field" role="group" aria-label={t('Исправить оценку')}>
      <label htmlFor={id}>{t('Что оценка упустила')}</label>
      <textarea id={id} value={reason} onChange={(event) => setReason(event.target.value)} />
      <div className="actions">
        <Button
          busy={props.busy}
          disabled={!reason.trim()}
          onClick={() => void props.onSend(reason)}
        >
          {t('Отправить на пересмотр')}
        </Button>
      </div>
    </div>
  );
}

/** career-skills.html «Отправлено на пересмотр»: строка с «Отозвать», пока итога нет. */
export function AppealSent({ onWithdraw }: { readonly onWithdraw?: () => void }) {
  return (
    <div className="sk-toast">
      <span role="status">{t('Ответ отправлен на пересмотр. Итог придёт сюда')}</span>
      <button className="btn is-quiet" type="button" onClick={onWithdraw}>
        {t('Отозвать')}
      </button>
    </div>
  );
}

/** «Что добавить в профиль»: карточка под оценкой, пока факты не разобраны. */
export function ResultFacts({ record, busy, failed, onFacts }: SkillResultProps) {
  if (record.profileFacts?.status !== 'pending' || !onFacts) return null;
  return (
    <SkillCaseFacts facts={record.profileFacts} busy={busy} failed={failed} onSend={onFacts} />
  );
}

/** «Не согласны с оценкой?»: «Верно» закрывает блок, «Исправить» открывает поле замечания. */
export function Dispute({ busy, onAppeal }: Pick<SkillResultProps, 'busy' | 'onAppeal'>) {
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
        {t('Не согласны с оценкой?')}
        <Icon name="down" />
      </summary>
      {open ? (
        <>
          <div className="sk-fb">
            <span>{t('Оценка верна?')}</span>
            <button className="chip" type="button" aria-pressed={false} onClick={close}>
              {t('Верно')}
            </button>
            <button
              className="chip"
              type="button"
              aria-pressed={fixing}
              onClick={() => setFixing(true)}
            >
              {t('Исправить')}
            </button>
          </div>
          {fixing ? <AppealField busy={busy} onSend={appeal} /> : null}
        </>
      ) : null}
    </details>
  );
}

function NotCounted(props: SkillResultProps) {
  const { evaluation } = props.record;
  return (
    <section className="skm-card skm-state" aria-labelledby="q-title">
      <h2 id="q-title">{notCountedTitle(evaluation)}</h2>
      <p>{missedLine(evaluation)}</p>
      {props.failed ? <StatusLine state="err" text={SEND_ERROR} /> : null}
      <div className="skm-two">
        <button className="btn" type="button" onClick={props.onAgain}>
          {t('Пройти ещё раз')}
        </button>
        <button className="btn is-quiet" type="button" disabled={props.busy} onClick={props.onNext}>
          {t('Следующий вопрос')}
        </button>
      </div>
    </section>
  );
}

/** Действия под пунктами: столбиком, как в макете 390. */
function Links(props: SkillResultProps & { readonly ask: boolean }) {
  return (
    <div className="skm-links">
      {props.ask ? (
        <button className="btn is-quiet" type="button" disabled={props.busy} onClick={props.onSkip}>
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
  );
}

/** 390 «Результат ответа»: пункты оценки, действия и подтверждение навыка над меню. */
export function SkillResult(props: SkillResultProps) {
  const { record, position, busy } = props;
  const [sending, setSending] = useState(false);
  // Пересмотр идёт тем же запросом: пока он не вернулся, итог придёт сюда.
  const appeal = async (reason: string) => {
    setSending(true);
    try {
      return await props.onAppeal(reason);
    } finally {
      setSending(false);
    }
  };
  if (record.evaluation.grade === 'not_confirmed') return <NotCounted {...props} />;
  const ask = canConfirm(record);
  return (
    <>
      {sending || props.appealPending ? <AppealSent onWithdraw={props.onWithdraw} /> : null}
      <section className="skm-card sk-card" aria-labelledby="q-title">
        <Head position={position} />
        <h2 className="skm-res-t" id="q-title">
          {acceptedTitle(record.evaluation)}
        </h2>
        <Marks evaluation={record.evaluation} />
        {props.failed ? <StatusLine state="err" text={SEND_ERROR} /> : null}
        <Links {...props} ask={ask} />
        {props.appealPending ? null : <Dispute busy={busy} onAppeal={appeal} />}
      </section>
      <ResultFacts {...props} />
      <div className="skm-dock">
        <Button variant="primary" icon="check" busy={busy} onClick={props.onNext}>
          {ask
            ? t('Подтвердить «{skill}»', { skill: record.assessmentCase.skillName })
            : t('Следующий вопрос')}
        </Button>
      </div>
    </>
  );
}
