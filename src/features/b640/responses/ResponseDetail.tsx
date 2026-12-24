import { t } from '../../../../shared/i18n/t';
import { pressSend } from '../apply/applyIntent';
import { useRef, useState } from 'react';
import type { ApplicationView } from '../../applications/applicationsApi';
import type { ApplyConsentEntry } from '../../../../shared/applyConsent';
import { ConsentItems, ConsentTextLink } from '../account/consentParts';
import { Button, Icon, Link, ResultLine, StatusLine, useToast } from '../kit';
import {
  stageEventTitle,
  timeline,
  type ListedResponse,
  type TimelineEvent,
} from './model/responseList';
import { responsePlatform, vacancyOn } from './model/platform';
import { reminderDraft } from './model/reminderDraft';
import { RejectionReasonForm } from './RejectionReasonForm';
import { ResponseHiring } from './ResponseHiring';
import { ResponseNotes } from './ResponseNotes';
import type { ApplicationNotes } from './data/notesApi';
import { useApplyConsents } from './useApplyConsents';
import { useSentMessages } from './useSentMessages';
import { actionPath } from './ResponsesTable';
import { ChatBlock, hasChatBlock } from './ChatBlock';
import { DeleteResponse } from './DeleteResponse';
import { InterviewActions } from './InterviewActions';
import { useRecordingLine } from './useRecordingLine';
import {
  marksFor,
  useResponseActions,
  useResponseWriter,
  type Mark,
  type Outcome,
  type ResponseActions,
} from './useResponseActions';
import { PrimaryDemoted, usePrimaryClass } from '../kit/Button';

/** B787: сохранённый текст согласия, поручение, по которому оно дано, и данные записи. */
function ConsentRecord({ entry }: { readonly entry: ApplyConsentEntry }) {
  const facts = [
    entry.employer,
    entry.host,
    `${entry.occurredAt.slice(0, 19).replace('T', ' ')} UTC`,
    t('Команда: {command}', { command: entry.command }),
    ...(entry.checkboxLabel ? [t('Подпись у галочки: {label}', { label: entry.checkboxLabel })] : []),
    ...(entry.policySha256 ? [t('SHA-256 политики: {hash}', { hash: entry.policySha256 })] : []),
    t('Поручение: {version}', { version: entry.mandateVersion }),
  ];
  return (
    <ConsentTextLink title={t('Согласие на обработку данных')}>
      <p className="c5-lead">{entry.checkboxText}</p>
      <ul className="c5-list">
        {facts.map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
        {entry.policyUrl ? (
          <li>
            <a href={entry.policyUrl} target="_blank" rel="noopener noreferrer">
              {t('Политика работодателя')}
            </a>
          </li>
        ) : null}
      </ul>
      <ConsentItems capability="actions_on_behalf" versionId={entry.mandateVersion} />
    </ConsentTextLink>
  );
}

/** Отправленное согласие на широком экране стоит одной строкой макета: название и ссылка на текст. */
function rowClass(item: TimelineEvent): string {
  return item.consent?.results.at(-1)?.result === 'sent' ? 'on od-consent' : 'on';
}

function Events({ events }: { readonly events: readonly TimelineEvent[] }) {
  return (
    <ul className="tl">
      {events.map((item) => (
        <li className={rowClass(item)} key={`${item.title}-${item.at}`}>
          <Icon name={item.icon} />
          <span className="od-ev">
            <b>{item.title}</b>
            {item.note ? <small>{item.note}</small> : null}
            {item.consent ? <ConsentRecord entry={item.consent} /> : null}
          </span>
          <span className="when num">{item.when}</span>
        </li>
      ))}
    </ul>
  );
}

interface HistoryProps {
  readonly application: ApplicationView;
  /** Стадию уже называет строка списка: событие о ней в истории только повторяло бы её. */
  readonly inRow: boolean;
}

function History({ application, inRow }: HistoryProps) {
  const messages = useSentMessages(application.clusterId);
  const consents = useApplyConsents(application.id);
  const events = timeline(application, new Date(), messages, consents).filter(
    (event) => !inRow || event.title !== stageEventTitle(application.stage),
  );
  if (events.length === 0) return null;
  // Макет: до трёх событий видны все, длинную историю сворачиваем после первого.
  const shown = events.length <= 3 ? events.length : 1;
  const rest = events.slice(shown);
  return (
    <div className="od-was">
      <h4>{t('Что было')}</h4>
      <Events events={events.slice(0, shown)} />
      {rest.length > 0 ? (
        <details className="more-n">
          <summary className="btn is-quiet">
            <Icon name="down" />
            {t(
              'Ещё {count, plural, one {# событие} few {# события} many {# событий} other {# события}}',
              { count: rest.length },
            )}
          </summary>
          <Events events={rest} />
        </details>
      ) : null}
    </div>
  );
}

/** Результат или ошибка действия на его месте. */
function OutcomeLine({ outcome }: { readonly outcome: Outcome }) {
  if (outcome.kind === 'done') return <ResultLine text={outcome.text} />;
  if (outcome.kind !== 'error') return null;
  return (
    <StatusLine
      state="err"
      text={outcome.text}
      action={
        <Button size="sm" onClick={outcome.retry}>
          {t('Повторить')}
        </Button>
      }
    />
  );
}

interface MarksProps {
  readonly marks: readonly Mark[];
  readonly disabled: boolean;
  readonly onMark: (target: Mark) => void;
}

function MarkMenu({ marks, disabled, onMark }: MarksProps) {
  const ref = useRef<HTMLDetailsElement>(null);
  if (marks.length === 0) return null;
  return (
    <details className="ways" ref={ref}>
      <summary className="btn is-quiet">{t('Отметить ответ')}</summary>
      <ul className="ways-list">
        {marks.map((target) => (
          <li key={target.stage}>
            <button
              className="row-act"
              type="button"
              disabled={disabled}
              onClick={() => {
                if (ref.current) ref.current.open = false;
                onMark(target);
              }}
            >
              {target.label}
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}

interface ReminderProps {
  readonly fieldId: string;
  readonly draft: string;
  readonly onChange: (value: string) => void;
}

function ReminderDraft({ fieldId, draft, onChange }: ReminderProps) {
  return (
    <div className="lk-inline">
      <div className="lk-dr-top">
        <label className="lk-lbl" htmlFor={fieldId}>
          {t('Напоминание')}
        </label>
      </div>
      <textarea
        className="lk-draft lk-edit"
        id={fieldId}
        rows={5}
        value={draft}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
    </div>
  );
}

/** Копирует текст и говорит о результате тостом. */
function useCopy(text: string): () => void {
  const toast = useToast();
  return () => {
    const failed = () => toast.show({ text: t('Не получилось скопировать') });
    try {
      void navigator.clipboard
        .writeText(text)
        .then(() => toast.show({ text: t('Текст скопирован') }))
        .catch(failed);
    } catch {
      failed();
    }
  };
}

interface ActionsProps {
  readonly item: ListedResponse;
  readonly actions: ResponseActions;
  readonly draft: string;
}

function NextActions({ item, actions, draft }: ActionsProps) {
  const { application, row } = item;
  const copy = useCopy(draft);
  const lead = usePrimaryClass();
  const busy = actions.outcome.kind === 'busy';
  const interview = application.stage === 'interview';
  const past = interview && row.tag.tone === 'ok';
  const marks = marksFor(application.stage);
  // o01c: после интервью «В архив» — в «Другом способе», остальные отметки — в меню.
  const archive = past ? marks.find((mark) => mark.stage === 'archived') : undefined;
  const menuMarks = archive ? marks.filter((mark) => mark !== archive) : marks;
  return (
    <div className="actions">
      {row.action && row.action.kind !== 'debrief' ? (
        <Link
          className={lead}
          to={actionPath(row)}
          onClick={() => row.action && pressSend(row.action, actionPath(row))}
        >
          <Icon name={row.action.icon} />
          {row.action.label}
        </Link>
      ) : null}
      {row.remind ? (
        <>
          <Button variant="primary" icon="check" busy={busy} onClick={actions.remindSent}>
            {t('Я напомнил')}
          </Button>
          <Button icon="copy" onClick={copy}>
            {t('Скопировать')}
          </Button>
        </>
      ) : null}
      {interview ? (
        <InterviewActions
          responseId={application.id}
          ahead={!past}
          archive={archive}
          disabled={busy}
          onArchive={actions.mark}
        />
      ) : null}
      {application.stage === 'archived' ? (
        <Button icon="undo" busy={busy} onClick={actions.restore}>
          {t('Вернуть из архива')}
        </Button>
      ) : null}
      <MarkMenu marks={menuMarks} disabled={busy} onMark={actions.mark} />
    </div>
  );
}

function pastInterview(item: ListedResponse): boolean {
  return item.application.stage === 'interview' && item.row.tag.tone === 'ok';
}

/** Что дальше: после интервью — вопрос, как оно прошло, и есть ли запись (макет o01c). */
function NextLine({ item }: { readonly item: ListedResponse }) {
  const past = pastInterview(item);
  const recording = useRecordingLine(item.application.id, past);
  const silent = item.application.followUp?.urgency === 'stale';
  if (!past && item.application.stage === 'applied' && !silent && !item.row.yours && !item.row.remind) {
    return (
      <p>
        {t('Ждём ответа «{company}».', { company: item.row.company })}
      </p>
    );
  }
  if (!past) {
    return (
      <p>
        <b>{item.row.next}</b>
      </p>
    );
  }
  return (
    <p>
      <b>{t('Как прошло интервью с {company}?', { company: item.row.company })}</b>
      {recording ? ` ${recording}` : null}
    </p>
  );
}

function VacancyLink({ application }: { readonly application: ApplicationView }) {
  const url = application.vacancy?.url;
  if (!url || !/^https?:\/\//u.test(url)) return null;
  // Рядом с перепиской площадка не называется (макет B795).
  const label = hasChatBlock(application)
    ? t('Открыть вакансию')
    : vacancyOn(responsePlatform(application));
  return (
    <a className="row-act" href={url} target="_blank" rel="noopener noreferrer">
      <Icon name="out" /> {label}
    </a>
  );
}

export interface ResponseDetailProps {
  readonly item: ListedResponse;
  readonly titleId: string;
  /** Отклик изменился на сервере: обновить строку списка. */
  readonly onChanged: (next: ApplicationView) => void;
  /** B943: кандидат удалил ручную запись — убрать строку из списка. */
  readonly onDeleted: (applicationId: string) => void;
  /** Меняется, когда приложение прочитало чат отклика заново. */
  readonly chatStamp?: string;
  readonly onChatSeen?: (applicationId: string) => void;
  readonly notes: ApplicationNotes;
}

const noSeen = (): void => undefined;

const BELOW_STAGES: ReadonlySet<ApplicationView['stage']> = new Set([
  'applied',
  'responded',
  'archived',
]);

/**
 * B795: при переписке hh смена стадии стоит под откликом, рядом со ссылкой на вакансию (макет).
 * Своё действие строки, напоминание и сбой доставки остаются в «Что дальше».
 */
function stepsBelow({ application, row }: ListedResponse): boolean {
  if (!hasChatBlock(application) || !BELOW_STAGES.has(application.stage)) return false;
  return !row.action && !row.remind && !row.failure;
}

interface NextSectionProps {
  readonly item: ListedResponse;
  readonly titleId: string;
  readonly actions: ResponseActions;
  readonly chatLeads: boolean;
  /** Кнопки стадии стоят под откликом. */
  readonly below: boolean;
}

/** «Что дальше»: что случилось с откликом и главный шаг по нему. */
function NextSection({ item, titleId, actions, chatLeads, below }: NextSectionProps) {
  const { application, row } = item;
  const [draft, setDraft] = useState(() => reminderDraft(application));
  // Ответ и отказ видны в переписке и в строке списка: остаётся имя отклика для скринридера.
  if (below && application.stage !== 'applied') {
    return (
      <>
        <h3 className="vh" id={titleId}>
          {row.role}
        </h3>
        {/* На 390 строка таблицы не показывает «Что дальше»: одна строка под названием (макет). */}
        <p className="ch-next only-mob">
          <b>{row.next}</b>
          {row.event ? ` · ${row.event}` : null}
        </p>
      </>
    );
  }
  return (
    <>
      <h3 className="od-head" id={titleId}>
        {t('Что дальше')}
      </h3>
      {row.failure ? <StatusLine state="err" text={t('Не доставлен · {failure}', { failure: row.failure })} /> : null}
      <NextLine item={item} />
      {row.remind ? (
        <ReminderDraft fieldId={`${titleId}-drt`} draft={draft} onChange={setDraft} />
      ) : null}
      {below ? null : (
        <PrimaryDemoted.Provider value={chatLeads}>
          <NextActions item={item} actions={actions} draft={draft} />
          <OutcomeLine outcome={actions.outcome} />
        </PrimaryDemoted.Provider>
      )}
    </>
  );
}

/** Раскрытый отклик (O1c): что дальше, переписка, что было, заметка и ссылка на вакансию. */
export function ResponseDetail(props: ResponseDetailProps) {
  const { item, titleId, onChanged, chatStamp = '', onChatSeen = noSeen } = props;
  const { application } = item;
  const writer = useResponseWriter(application, onChanged);
  const actions = useResponseActions(application, writer);
  // Главная кнопка одна (макет B795): пока она в переписке, «Что дальше» — обычные.
  const [chatLeads, setChatLeads] = useState(false);
  const below = stepsBelow(item);
  return (
    <>
      <NextSection
        item={item}
        titleId={titleId}
        actions={actions}
        chatLeads={chatLeads}
        below={below}
      />
      {application.stage === 'rejected' ? (
        <RejectionReasonForm key={application.id} applicationId={application.id} />
      ) : null}
      {hasChatBlock(application) ? (
        <ChatBlock
          applicationId={application.id}
          titleId={titleId}
          stamp={chatStamp}
          onSeen={onChatSeen}
          onLead={setChatLeads}
        />
      ) : null}
      <History application={application} inRow={below && application.stage !== 'applied'} />
      <ResponseNotes applicationId={application.id} notes={props.notes} />
      {below ? (
        <>
          <div className="ch-foot">
            <VacancyLink application={application} />
            <NextActions item={item} actions={actions} draft="" />
          </div>
          <OutcomeLine outcome={actions.outcome} />
        </>
      ) : (
        <VacancyLink application={application} />
      )}
      {application.vacancy?.company ? (
        <ResponseHiring company={application.vacancy.company} />
      ) : null}
      <DeleteResponse application={application} onDeleted={props.onDeleted} />
    </>
  );
}
