import type { ReactNode } from 'react';
import { t } from '../../../../shared/i18n/t';
import { rich } from '../../i18n/rich';
import type { HhChatQuestionnaire } from '../../../../shared/hhChatQuestionnaire';
import { QUESTIONNAIRE_ANSWER_MAX_LENGTH } from '../../../../shared/applicationQuestionnaire';
import { Button, Icon, Link, ResultLine, StatusLine, useIsMobile } from '../kit';
import { buildNodePath } from '../routes';
import { CtxHead } from '../shell/CtxHead';
import { useScreenChrome, useShell } from '../shell/ShellContext';
import { chatAskLabel, chatMeta } from './model/chatFormModel';
import { answerOf, readiness, readinessTitle, type FormReadiness } from './model/formModel';
import { useChatQuestionnaire, type ChatQuestionnaireState } from './hh/useChatQuestionnaire';
import { chatReadyLine } from './model/phoneTexts';
import { shownQuestionText } from './model/standardQuestion';
import { SentReplies, useSentReplies } from './SentReplies';
import type { SentAutoReply } from '../../../../shared/applicationChat';

/** Пройденный шаг: ссылка-заглушка без адреса, как в макете, — отклик уже ушёл. */
function DoneStep({ label, checked }: { readonly label: string; readonly checked: boolean }) {
  return (
    // eslint-disable-next-line jsx-a11y/anchor-is-valid -- шаг пройден и недоступен, у заглушки нет адреса
    <a className="r6-step-done" aria-disabled="true">
      {checked ? <Icon name="check" /> : null}
      {label}
    </a>
  );
}

/** Шаги отклика уже пройдены: вкладки только показывают путь, анкета — текущий шаг (o04t). */
function ChatSteps() {
  const { path } = useShell();
  return (
    <nav className="tabs sec-tabs r6-steps resp-tabs" aria-label={t('Отклик')}>
      <div className="sec-tabs-in">
        <DoneStep label={t('Резюме')} checked />
        <DoneStep label={t('Письмо')} checked />
        <a href={`${path}?step=chat`} aria-current="page">
          {t('Анкета')}
        </a>
        <DoneStep label={t('Отправка')} checked={false} />
      </div>
    </nav>
  );
}

function focusField(fieldId: string): void {
  const field = document.getElementById(fieldId);
  field?.scrollIntoView({ block: 'center' });
  field?.focus();
}

const fieldIdOf = (questionId: string) => `tt-${questionId}`;

interface ActionsProps {
  readonly ready: FormReadiness;
  readonly chat: ChatQuestionnaireState;
  /** Обводкой и без значка (g06z на 390). */
  readonly quiet?: boolean;
}

/** «Ответьте на N вопросов» ведёт к первому пустому; «Отправить анкету» — когда готовы все. */
function ChatActions({ ready, chat, quiet }: ActionsProps) {
  const next = ready.nextRequired;
  const done = chat.sent.kind === 'done';
  const going = chat.sent.kind === 'busy';
  // B947, макет «b»: один вопрос — не анкета, кнопка одна.
  const single = ready.total === 1;
  return (
    <>
      {next && !single ? (
        <Button variant="primary" icon="edit" onClick={() => focusField(fieldIdOf(next.id))}>
          {chatAskLabel(ready.missingRequired)}
        </Button>
      ) : null}
      <Button
        variant={next || done || quiet ? undefined : 'primary'}
        icon={quiet ? undefined : 'send'}
        disabled={Boolean(next) || done || going}
        busy={chat.sent.kind === 'busy'}
        onClick={chat.send}
      >
        {single ? t('Отправить') : t('Отправить анкету')}
      </Button>
    </>
  );
}

function SentLine({
  chat,
  single,
}: {
  readonly chat: ChatQuestionnaireState;
  readonly single: boolean;
}) {
  const sent = chat.sent;
  if (sent.kind === 'error') return <StatusLine state="err" text={sent.text} />;
  if (sent.kind === 'busy') return <StatusLine state="wait" text={t('отправляется')} />;
  if (sent.kind !== 'done') return null;
  return <ResultLine text={single ? t('Ответ отправлен') : t('Анкета отправлена в чат hh.ru')} />;
}

function Questions({
  form,
  chat,
}: {
  readonly form: HhChatQuestionnaire;
  readonly chat: ChatQuestionnaireState;
}) {
  return (
    <ul>
      {form.questions.map((question) => {
        const fieldId = fieldIdOf(question.id);
        return (
          <li className="qa" key={question.id}>
            <div className="qa-q">
              <span>{shownQuestionText(question)}</span>
            </div>
            <div className="field">
              <label className="vh" htmlFor={fieldId}>
                {t('Ваш ответ')}
              </label>
              <textarea
                id={fieldId}
                rows={2}
                placeholder={t('Ваш ответ')}
                maxLength={QUESTIONNAIRE_ANSWER_MAX_LENGTH}
                value={answerOf(chat.draft, question.id)}
                readOnly={chat.sent.kind === 'done' || chat.sent.kind === 'busy'}
                onChange={(event) => chat.setAnswer(question.id, event.currentTarget.value)}
                onBlur={chat.save}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

function ChatHead({ form }: { readonly form: HhChatQuestionnaire }) {
  const title = [form.vacancyTitle, form.vacancyCompany].filter(Boolean).join(' · ');
  return (
    <CtxHead
      kind={t('Отклик')}
      title={title || t('Отклик')}
      meta={chatMeta(form)}
      open={{
        path: buildNodePath('o01c', { responseId: form.applicationId }),
        label: t('Открыть: отклик'),
      }}
    />
  );
}

/** Один вопрос (макет «b»): кнопка в карточке, после отправки карточки нет. */
function SingleSide({ children }: { readonly children?: ReactNode }) {
  return (
    <div className="col">
      <aside className="qa-side" aria-label={t('Ответ работодателю')}>
        <p className="qa-count">{t('Ответ не отправлен')}</p>
        {children ? <div className="actions">{children}</div> : null}
      </aside>
    </div>
  );
}

function ReadySide({ ready }: { readonly ready: FormReadiness }) {
  return (
    <div className="col">
      <aside className="qa-side" aria-label={t('Готовность анкеты')}>
        <p className="qa-count">
          {rich(
            t(
              '<b>{answered} из {total}</b> {answered, plural, one {готов} few {готовы} many {готово} other {готовы}}',
              { answered: ready.answered, total: ready.total },
            ),
            {
              b: (text) => <b className="num">{text}</b>,
            },
          )}
        </p>
      </aside>
    </div>
  );
}

/** Справа от анкеты (на компьютере): готовность и кнопки, у одного вопроса — карточка с кнопкой. */
function ChatSide({
  ready,
  chat,
  mobile,
}: {
  readonly ready: FormReadiness;
  readonly chat: ChatQuestionnaireState;
  readonly mobile: boolean;
}) {
  if (ready.total === 1) {
    if (chat.sent.kind === 'done') return null;
    return <SingleSide>{mobile ? null : <ChatActions ready={ready} chat={chat} />}</SingleSide>;
  }
  return (
    <>
      <ReadySide ready={ready} />
      {mobile ? null : (
        <div className="act-dock is-auto qa-dock">
          <ChatActions ready={ready} chat={chat} />
        </div>
      )}
    </>
  );
}

/** Один вопрос — макет «b»; анкета из нескольких — прежние заголовки o04t. */
function formTitle(ready: FormReadiness, mobile: boolean): string {
  if (ready.total === 1) return t('Ответьте работодателю');
  return mobile ? t('Работодатель прислал анкету в чат hh.ru') : readinessTitle(ready);
}

function ChatForm({
  form,
  chat,
  sent,
}: {
  readonly form: HhChatQuestionnaire;
  readonly chat: ChatQuestionnaireState;
  /** B947: ушедшее по поручению раньше — под вопросами, которые ждут человека. */
  readonly sent: readonly SentAutoReply[] | null;
}) {
  const ready = readiness(form.questions, chat.draft);
  const mobile = useIsMobile();
  const single = ready.total === 1;
  const heading = formTitle(ready, mobile);
  // g06z: ответы готовы — на 390 кнопка идёт сразу под пояснением, не закреплённой полосой.
  const upFront = mobile && !single && !ready.nextRequired;
  const actions = (
    <div className={upFront ? 'actions ap-state' : 'actions qa-mob'}>
      <ChatActions ready={ready} chat={chat} quiet={upFront} />
    </div>
  );
  return (
    <>
      <ChatHead form={form} />
      <div className="col">
        <section className="lead" aria-labelledby="tt-title">
          <h2 className="lead-title is-long" id="tt-title">
            {heading}
          </h2>
          {mobile && !single ? (
            <p className="ap-note-line">
              {ready.nextRequired ? readinessTitle(ready) : chatReadyLine(ready.total)}
            </p>
          ) : null}
          {upFront ? actions : null}
          {upFront ? <SentLine chat={chat} single={single} /> : null}
          <Questions form={form} chat={chat} />
          {chat.saveError ? <StatusLine state="err" text={chat.saveError} /> : null}
          {upFront ? null : <SentLine chat={chat} single={single} />}
          {upFront ? null : actions}
        </section>
        {sent?.length ? <SentReplies replies={sent} below /> : null}
      </div>
      <ChatSide ready={ready} chat={chat} mobile={mobile} />
    </>
  );
}

function NoChatForm({ applicationId }: { readonly applicationId: string }) {
  return (
    <div className="col">
      <section className="lead" aria-labelledby="tt-title">
        <h2 className="lead-title" id="tt-title">
          {t('В чате hh.ru нет анкеты')}
        </h2>
        <div className="actions">
          <Link className="btn" to={buildNodePath('o01c', { responseId: applicationId })}>
            <Icon name="right" />
            {t('Открыть: отклик')}
          </Link>
        </div>
      </section>
    </div>
  );
}

function Body({
  applicationId,
  chat,
}: {
  readonly applicationId: string;
  readonly chat: ChatQuestionnaireState;
}) {
  const { state } = chat;
  const form = state.data;
  const sent = useSentReplies(applicationId);
  const open = form?.state === 'ready' && !form.submittedAt;
  // B947: заполнять нечего — показываем то, что ушло по поручению.
  if (form && !open && sent?.length) {
    return (
      <>
        <ChatHead form={form} />
        <SentReplies replies={sent} />
      </>
    );
  }
  if (form?.state === 'ready') return <ChatForm form={form} chat={chat} sent={sent} />;
  if (state.status === 'error' && !form) {
    return (
      <div className="col">
        <StatusLine
          state="err"
          text={state.error}
          action={
            <Button variant="quiet" size="sm" onClick={chat.reload}>
              {t('Повторить')}
            </Button>
          }
        />
      </div>
    );
  }
  if (!form)
    return (
      <div className="col">
        <StatusLine state="wait" text={t('Загружаем анкету')} />
      </div>
    );
  return <NoChatForm applicationId={applicationId} />;
}

/** O4t: анкета, которую работодатель прислал в чат отклика hh.ru. */
export function ChatFormScreen({ applicationId }: { readonly applicationId: string }) {
  const chat = useChatQuestionnaire(applicationId);
  useScreenChrome({ title: t('Отклик'), crumb: t('Анкета') });
  return (
    <>
      <ChatSteps />
      <div
        className="page two"
        data-b640-node="o02"
        data-b640-section="apply"
        data-apply-step="chat"
      >
        <Body applicationId={applicationId} chat={chat} />
      </div>
    </>
  );
}
