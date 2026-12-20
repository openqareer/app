import { t } from '../../../../shared/i18n/t';
import { dayMonth, isRussianInterface } from '../../../../shared/i18n/dates';
import { useId, useState, type ComponentProps, type ReactNode } from 'react';
import { wasSent } from '../../../../shared/applicationSent';
import { deliverMark, UnsavedMark, useKeptMark } from './markSent';
import { listApplications, patchApplication } from '../../applications/applicationsApi';
import { recordVacancyApplication } from '../../coach/coachApi';
import { apiErrorMessage } from '../../coach/apiClient';
import type { ApprovedVacancyLetterResult } from '../../vacancies/vacancyLetterApi';
import { Button, Icon, Link, ResultLine, StatusLine, useToast } from '../kit';
import { HhAlready } from './hh/HhPhoneStates';
import { buildNodePath } from '../routes';
import { sendFrom, viaPlatform } from '../responses/model/platform';
import { isTauriEnvironment } from '../../../services/desktop/desktopBridge';
import { hhVacancyIdFromUrl } from '../../../../shared/hhCandidateSession';
import type { ApplyHead } from './model/applyModel';
import { HhSendStep, type HhSendStepProps } from './hh/HhSendStep';
import { SkipFromSend } from './SkipFromSend';
import { useStateCopy } from './wide/useStateCopy';

type Sent =
  { readonly kind: 'idle' | 'busy' | 'done' } | { readonly kind: 'error'; readonly text: string };

interface CopyItemProps {
  readonly label: string;
  readonly text: string;
  readonly onCopied?: () => void;
  /** Действие рядом с «Скопировать». */
  readonly action?: ReactNode;
}

export function CopyItem({ label, text, onCopied, action }: CopyItemProps) {
  const toast = useToast();
  const labelId = useId();
  const copy = () => {
    const failed = () => toast.show({ text: t('Не получилось скопировать') });
    try {
      void navigator.clipboard
        .writeText(text)
        .then(() => {
          toast.show({ text: t('Текст скопирован') });
          onCopied?.();
        })
        .catch(failed);
    } catch {
      failed();
    }
  };
  return (
    <li className="cb-item">
      <div className="cb-main">
        <p className="cb-l" id={labelId}>
          {label}
        </p>
        <p className="cb-t">{text}</p>
      </div>
      {action}
      <button
        className="icon-btn cb-copy"
        type="button"
        aria-label={t('Скопировать')}
        aria-describedby={labelId}
        onClick={copy}
      >
        <Icon name="copy" />
      </button>
    </li>
  );
}

interface MarkInput {
  readonly vacancyId: string;
  readonly head: ApplyHead;
  readonly sourceType: string;
  readonly applicationId: string;
}

/**
 * «Я откликнулся». Со ссылкой на вакансию — прежняя отметка отклика; без ссылки (её требует
 * тот маршрут) стадия меняется у самой карточки, которую создало одобрение письма.
 */
export async function markApplied({
  vacancyId,
  head,
  sourceType,
  applicationId,
}: MarkInput): Promise<void> {
  await deliverMark(async () => {
    if (head.url) {
      await recordVacancyApplication({
        clusterId: vacancyId,
        status: 'applied',
        vacancy: { title: head.title, company: head.company, url: head.url, source: sourceType },
      });
      return;
    }
    const card = (await listApplications()).find((item) => item.id === applicationId);
    if (!card) throw new Error('application_missing');
    // B870: убранная в архив до отправки карточка тоже становится откликом.
    if (wasSent(card)) return;
    await patchApplication(card.id, { expectedVersion: card.version, stage: 'applied' });
  });
}

/** B870: отклик из приложения ушёл, а отметка не прошла — это видно под шагом. */
function MarkedHhSend({
  mark,
  ...step
}: Omit<ComponentProps<typeof HhSendStep>, 'onSent'> & { readonly mark: () => Promise<void> }) {
  const kept = useKeptMark(mark);
  return (
    <>
      <HhSendStep {...step} onSent={kept.run} />
      <UnsavedMark mark={kept} />
    </>
  );
}

/** «одобрено 18.11» — дата одобрения письма. */
export function approvedLabel(approvedAt: string): string {
  const day = dayMonthDigits(approvedAt);
  return day ? t('одобрено {day}', { day }) : t('одобрено');
}

/** «28.11»; непрочитанная дата — пусто. */
function dayMonthDigits(iso: string | undefined): string | undefined {
  const date = new Date(iso ?? '');
  if (Number.isNaN(date.getTime())) return undefined;
  if (!isRussianInterface()) return dayMonth(date, 'short');
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}`;
}

export function NeedsLetter({ onLetter }: { readonly onLetter: () => void }) {
  return (
    <section className="lead" aria-labelledby="w-title">
      <h2 className="lead-title is-long" id="w-title">
        {t('Сначала одобрите письмо')}
      </h2>
      <div className="actions">
        <Button variant="primary" icon="file" onClick={onLetter}>
          {t('К письму')}
        </Button>
      </div>
    </section>
  );
}

/** Версия резюме собрана заново: сначала её одобряют. */
export function NeedsResume({ onResume }: { readonly onResume: () => void }) {
  return (
    <section className="lead" aria-labelledby="w-title">
      <h2 className="lead-title is-long" id="w-title">
        {t('Сначала одобрите резюме')}
      </h2>
      <div className="actions">
        <Button variant="primary" icon="file" onClick={onResume}>
          {t('К резюме')}
        </Button>
      </div>
    </section>
  );
}

interface SentActionsProps {
  readonly mobile: boolean;
  readonly sent: Sent;
  readonly responsePath: string;
  readonly onConfirm: () => void;
  readonly vacancyId: string;
}

function SentActions({ mobile, sent, responsePath, onConfirm, vacancyId }: SentActionsProps) {
  if (sent.kind !== 'done') {
    return (
      <div className="actions ap-state">
        <Button variant="primary" icon="checkc" busy={sent.kind === 'busy'} onClick={onConfirm}>
          {mobile ? t('Отправил') : t('Я откликнулся')}
        </Button>
        {mobile ? <SkipFromSend vacancyId={vacancyId} /> : null}
      </div>
    );
  }
  return (
    <>
      <ResultLine text={t('Отклик отмечен как отправленный')} />
      <div className="actions">
        <Link className="btn is-primary" to={responsePath}>
          <Icon name="right" />{t('К отклику')}
        </Link>
      </div>
    </>
  );
}

interface AlreadySentProps {
  readonly platform: ApplyHead['platform'];
  readonly responseId: string;
  readonly sentAt?: string;
}

/** Отклик уже ушёл: площадка отправки и переход к нему. */
function AlreadySent({ platform, responseId, sentAt }: AlreadySentProps) {
  const mobile = useStateCopy();
  if (mobile && platform && platform.label === 'hh.ru') {
    return (
      <section className="lead" aria-label={t('Отправка')}>
        <HhAlready path={buildNodePath('o01c', { responseId })} date={dayMonthDigits(sentAt)} />
      </section>
    );
  }
  return (
    <section className="lead" aria-label={t('Отправка')}>
      <ResultLine text={platform ? t('Отправлен {via}', { via: viaPlatform(platform) }) : t('Отклик отправлен')} />
      <div className="actions ap-state is-link">
        <Link className="btn is-primary" to={buildNodePath('o01c', { responseId })}>
          <Icon name="right" />{t('К отклику')}
        </Link>
      </div>
    </section>
  );
}

export interface SendStepProps {
  readonly vacancyId: string;
  readonly head: ApplyHead;
  /** Площадка в записи отклика: `hh`, `linkedin`, `manual`. */
  readonly sourceType: string;
  readonly approved: ApprovedVacancyLetterResult | null;
  readonly letterText: string;
  /** Ответы анкеты работодателя для вставки; пусто — анкеты нет. */
  readonly answersText?: string;
  /** Анкета hh.ru в приложении (B641). */
  readonly form: HhSendStepProps['form'];
  readonly onForm: HhSendStepProps['onForm'];
  readonly askNow?: boolean;
  readonly onAsked?: () => void;
  readonly onLetter: () => void;
  /** К шагу «Резюме»: там создаётся резюме hh.ru под вакансию. */
  readonly onResume?: () => void;
}

/** Шаг «Отправка»: в приложении вакансия hh.ru уходит откликом из входа кандидата (B704), иначе — веб (O4d). */
export function SendStep(props: SendStepProps) {
  const { vacancyId, head, sourceType, approved, letterText } = props;
  // Отклик, ушедший с этого шага, показывает его итог; «Отправлен» — только ушедший до открытия.
  const [opened] = useState({ vacancyId, sentId: head.sentId });
  if (opened.sentId && opened.vacancyId === vacancyId) {
    return <AlreadySent platform={head.platform} responseId={opened.sentId} sentAt={head.sentAt} />;
  }
  const hhVacancyId =
    approved && isTauriEnvironment() && head.url ? hhVacancyIdFromUrl(head.url) : null;
  if (!approved || !hhVacancyId) return <WebSendStep {...props} />;
  const applicationId = approved.applicationId;
  return (
    <MarkedHhSend
      vacancyId={vacancyId}
      hhVacancyId={hhVacancyId}
      head={head}
      applicationId={applicationId}
      approvedLabel={approvedLabel(approved.approvedAt)}
      letterText={letterText}
      mark={() => markApplied({ vacancyId, head, sourceType, applicationId })}
      onLetter={props.onLetter}
      onResume={props.onResume}
      form={props.form}
      onForm={props.onForm}
      askNow={props.askNow}
      onAsked={props.onAsked}
    />
  );
}

/** Шаг «Отправка» в вебе (O4d): письмо для вставки на площадке и отметка «Я откликнулся». */
function WebSendStep(props: SendStepProps) {
  const { vacancyId, head, sourceType, approved, letterText, onLetter } = props;
  const [sent, setSent] = useState<Sent>({ kind: 'idle' });
  const [copied, setCopied] = useState(false);
  const mobile = useStateCopy();
  if (!approved) return <NeedsLetter onLetter={onLetter} />;
  const applicationId = approved.applicationId;
  function confirm() {
    setSent({ kind: 'busy' });
    markApplied({ vacancyId, head, sourceType, applicationId })
      .then(() => setSent({ kind: 'done' }))
      .catch((reason: unknown) =>
        setSent({
          kind: 'error',
          text: apiErrorMessage(reason, t('Отметка не сохранилась. Повторите.')),
        }),
      );
  }

  const fromApp = head.url && !isTauriEnvironment() ? <FromAppLink /> : null;
  const title = head.platform ? t('Отправьте отклик {from}', { from: sendFrom(head.platform) }) : t('Отправьте отклик');
  return (
    <section className="lead" aria-labelledby="w-title">
      <h2 className="lead-title is-long" id="w-title">
        {mobile && copied ? copiedTitle(head, title) : title}
      </h2>
      {head.url ? (
        <div className="actions cb-top">
          <a className="btn m-ico" href={head.url} target="_blank" rel="noopener noreferrer">
            <Icon name="out" />
            {t('Открыть вакансию на сайте')}
          </a>
          {mobile ? null : fromApp}
        </div>
      ) : null}
      <ul className="cb-list" aria-label={t('Письмо для отклика')}>
        <CopyItem label={t('Сопроводительное письмо')} text={letterText} onCopied={() => setCopied(true)} />
        {props.answersText ? <CopyItem label={t('Ответы анкеты')} text={props.answersText} /> : null}
      </ul>
      <SentActions
        mobile={mobile}
        sent={sent}
        responsePath={buildNodePath('o01c', { responseId: applicationId })}
        onConfirm={confirm}
        vacancyId={vacancyId}
      />
      {mobile && fromApp ? <div className="actions cb-top ap-from-app">{fromApp}</div> : null}
      {sent.kind === 'error' ? <StatusLine state="err" text={sent.text} /> : null}
    </section>
  );
}

/** g06z «Веб: отправка вручную»: что сделано и что осталось — одной фразой. */
function copiedTitle(head: ApplyHead, title: string): string {
  const next = head.platform?.site ? t('Отправьте отклик на сайте') : title;
  return t('Письмо скопировано. {next} и отметьте здесь', { next });
}

function FromAppLink() {
  return (
    <Link className="row-act" to={buildNodePath('n06')}>
      {t('Отправлять из приложения')}
      <Icon name="right" />
    </Link>
  );
}
