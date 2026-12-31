import { t } from '../../../../shared/i18n/t';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useShell } from '../shell/ShellContext';
import { ActionDock, Button, Icon, PrimaryDemoted, type IconName } from '../kit';
import { usePrimaryClass } from '../kit/Button';
import { MobileSheet } from './MobileSheet';
import { InlineApply } from './inlineApply';
import { useOpened } from './useOpened';
import { useShowApproval } from './useShowApproval';
import type { ShownResume } from './useShownResume';
import type { QuestionnaireState } from './FormStep';
import type { LetterScreenState } from '../../vacancies/vacancyLetterController';
import type { LetterVariantsState } from './useLetterVariants';
import type { ApplyStep } from './model/applyModel';
import { answerOf } from './model/formModel';
import { missingRequiredLine } from './model/phoneTexts';
import { shownQuestionText } from './model/standardQuestion';

const SHEET_TITLES: Readonly<Record<ApplyStep, string>> = {
  resume: t('Резюме под эту вакансию'),
  letter: t('Письмо'),
  form: t('Вопросы работодателя'),
  send: t('Отправка'),
};

export interface MobileApplyProps {
  readonly step: ApplyStep;
  readonly setStep: (step: ApplyStep) => void;
  readonly letter: LetterScreenState;
  readonly variants: LetterVariantsState;
  readonly questionnaire: QuestionnaireState;
  readonly resumeOk: boolean;
  /** Приложенное резюме и можно ли с ним отправлять. */
  readonly resume: Pick<ShownResume, 'attached' | 'gate' | 'retry'>;
  readonly resumeSeen: boolean;
  /** Отклик отправляют на сайте работодателя. */
  readonly onSite: boolean;
  /** Форму на сайте работодателя заполняет приложение: вставлять кандидату нечего. */
  readonly viaApp?: boolean;
  /** Сайт компании (g06s): письмо, анкета и резюме стоят на странице, а не листами. */
  readonly inline: boolean;
  /** Форма на сайте: главная кнопка открывает её, отметка об отправке — в листе под ней. */
  readonly siteUrl: string | null;
  /** Отклик уходит по почте или в Telegram: формы на сайте нет. */
  readonly byContact?: boolean;
  /** Нажатие «Откликнуться»: по нему отклик встаёт в очередь. */
  readonly onApply: () => void;
  readonly hasForm: boolean;
  readonly facts: ReactNode;
  readonly letterBody: ReactNode;
  readonly resumeBody: ReactNode;
  /** B955: место «Одобрить резюме», пока новое резюме не одобрено: главная кнопка страницы. */
  readonly approveSlot?: (slot: HTMLElement | null) => void;
  /** Годится ли одобренное резюме, ещё неизвестно: место главной кнопки держится пустым. */
  readonly approveWaits?: boolean;
  readonly formBody: ReactNode;
  readonly sendBody: ReactNode;
  /** hh.ru: название резюме hh.ru, на основе которого уходит отклик (g06). */
  readonly baseResume?: string;
  /** Сайт компании из очереди: «Отметить отправленным» под кнопкой (g06s). */
  readonly markSent?: ReactNode;
  /** Из очереди: почему отправляет сам и куда — блоком под письмом. */
  readonly where?: ReactNode;
  /** B868: почему отправка сейчас невозможна (hh.ru закрыт проверкой VPN): строка у кнопки, кнопка не активна. */
  readonly hold?: ReactNode;
  /** Отклик уже отправлен (правка резюме после отказа): вместо кнопки отправки эта строка. */
  readonly sentNote?: string;
  /** Из очереди: «Не откликаюсь» под блоками страницы. */
  readonly skip?: ReactNode;
}

/**
 * Какой лист открыт. Шаг меняют и сами блоки («Отправить» в письме, одобрение резюме):
 * лист идёт за шагом, а одобренное резюме возвращает на страницу.
 */
function useSheet(step: ApplyStep, setStep: (step: ApplyStep) => void) {
  const { search, panel } = useShell();
  const [open, setOpen] = useState(() => new URLSearchParams(search).has('step'));
  const [seen, setSeen] = useState(step);
  // Кнопка страницы, открывшая лист: фокус вернётся на неё и после смены листов.
  const opener = useRef<HTMLElement | null>(null);
  if (seen !== step) {
    setSeen(step);
    setOpen(!(seen === 'resume' && step === 'letter'));
  }
  return {
    // Панель консультанта или уведомлений стоит над страницей: лист ждёт, пока её закроют (k06).
    shown: open && !panel ? step : null,
    show: (next: ApplyStep) => {
      opener.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      setStep(next);
      setSeen(next);
      setOpen(true);
    },
    close: () => {
      setOpen(false);
      window.requestAnimationFrame(() => opener.current?.focus());
    },
  };
}

interface RowProps {
  readonly icon: IconName;
  readonly title: string;
  readonly text?: string;
  readonly value?: string;
  readonly onOpen: () => void;
}

function Row({ icon, title, text, value, onOpen }: RowProps) {
  return (
    <li>
      <button type="button" className="ap-row" onClick={onOpen}>
        <Icon name={icon} />
        <span className="ap-row-t">
          <b>{title}</b>
          {text ? <span className="ap-row-s">{text}</span> : null}
        </span>
        {value ? <span className="ap-row-v">{value}</span> : null}
        <Icon name="right" />
      </button>
    </li>
  );
}

function Materials({
  props,
  show,
}: {
  readonly props: MobileApplyProps;
  readonly show: (step: ApplyStep) => void;
}) {
  const { letter, variants, resumeOk } = props;
  const text = letter.draft.text.trim();
  const approved = Boolean(letter.approval.saved);
  const base = props.baseResume
    ? t('На основе резюме: {baseResume}', { baseResume: props.baseResume })
    : undefined;
  return (
    <section className="ap-grp" aria-label={t('Письмо и резюме')}>
      <ul className="ap-list">
        <Row
          icon="mail"
          title={approved ? t('Письмо одобрено') : t('Письмо')}
          text={
            letter.draft.unordered
              ? t('Не подготовлено')
              : text || (letter.draft.error ? t('Письмо не собралось') : t('Собираем письмо…'))
          }
          value={
            !approved && variants.total > 1
              ? t('{number} из {total}', { number: variants.index + 1, total: variants.total })
              : undefined
          }
          onOpen={() => show('letter')}
        />
        <Row
          icon="file"
          title={t('Резюме под эту вакансию')}
          text={resumeOk ? t('Одобрено') : base}
          onOpen={() => show('resume')}
        />
      </ul>
    </section>
  );
}

function Questions({
  props,
  show,
}: {
  readonly props: MobileApplyProps;
  readonly show: (step: ApplyStep) => void;
}) {
  const { form, draft } = props.questionnaire;
  if (!props.hasForm) return null;
  const questions = form?.questions ?? [];
  const required = questions.some((question) => question.required);
  return (
    <section className="ap-grp" aria-labelledby="ap-questions">
      <h2 id="ap-questions" className="ap-gh">
        {t('Вопросы работодателя')}
        {required ? <span>{t('* обязательные')}</span> : null}
      </h2>
      <ul className="ap-list">
        {questions.map((question) => (
          <li key={question.id}>
            <button type="button" className="ap-row is-q" onClick={() => show('form')}>
              <b>
                {shownQuestionText(question)}
                {question.required ? ' *' : ''}
              </b>
              <span className="ap-row-v">{answerOf(draft, question.id)}</span>
              <Icon name="right" />
            </button>
          </li>
        ))}
        {questions.length === 0 ? (
          <Row icon="file" title={t('Анкета')} onOpen={() => show('form')} />
        ) : null}
      </ul>
    </section>
  );
}

/** Чего не хватает до отправки: сервер принимает отклик только с одобренным письмом. */
export function pending(props: MobileApplyProps): { text: string; warn?: boolean } | null {
  // B922: форму автоотклика заполняет приложение, вставлять кандидату нечего.
  if (props.inline || props.questionnaire.form?.autoApply) return null;
  if (props.onSite && !props.viaApp) {
    return props.byContact ? null : { text: t('Резюме и письмо вставьте в форму на сайте') };
  }
  if (props.letter.draft.unordered) return { text: t('Сначала подготовим письмо') };
  if (props.letter.approval.saved) {
    const { form, draft } = props.questionnaire;
    const missing = (form?.questions ?? []).filter(
      (question) => question.required && !answerOf(draft, question.id).trim(),
    );
    if (!missing.length) return null;
    return {
      text: missingRequiredLine(missing.map((question) => shownQuestionText(question))),
      warn: true,
    };
  }
  return {
    text: props.resumeOk ? t('Осталось одобрить письмо') : t('Осталось одобрить письмо и резюме'),
  };
}

/** B955: сначала одобряют новое резюме, отправка остаётся второй. */
const resumeLeads = (props: MobileApplyProps): boolean => Boolean(props.approveSlot);

/** Кнопка одобрения стоит или под неё держится место: «Откликнуться» обычная. */
export const hasLeadPlace = (props: MobileApplyProps): boolean =>
  resumeLeads(props) || props.approveWaits === true;

/** g06s: блоки идут подряд, как в макете сайта компании. */
function InlineBlocks({ props }: { readonly props: MobileApplyProps }) {
  const root = useRef<HTMLDivElement>(null);
  const shown = useRef(props.step);
  useShowApproval(root, props.step, resumeLeads(props), { block: 'resume', position: 'start' });
  // «К письму», «К анкете» из блоков и листа отправки ведут к блоку на странице.
  useEffect(() => {
    if (shown.current === props.step) return;
    shown.current = props.step;
    const block = root.current?.querySelector<HTMLElement>(`[data-block="${props.step}"]`);
    block?.scrollIntoView({ block: 'start' });
    block?.focus({ preventScroll: true });
  }, [props.step]);
  const block = (step: ApplyStep, body: ReactNode) => (
    <div className="ap-inline" data-block={step} tabIndex={-1}>
      {body}
    </div>
  );
  return (
    <PrimaryDemoted.Provider value>
      <InlineApply.Provider value>
        <div className="ap-blocks" ref={root}>
          {block('letter', props.letterBody)}
          {props.where ? <div className="ap-grp ap-where">{props.where}</div> : null}
          {props.hasForm ? block('form', props.formBody) : null}
          {block(
            'resume',
            <PrimaryDemoted.Provider value={!resumeLeads(props)}>
              {props.resumeBody}
            </PrimaryDemoted.Provider>,
          )}
          {props.skip}
        </div>
      </InlineApply.Provider>
    </PrimaryDemoted.Provider>
  );
}

function SendButton({
  props,
  onSend,
}: {
  readonly props: MobileApplyProps;
  readonly onSend: () => void;
}) {
  const lead = usePrimaryClass();
  if (props.sentNote) return <p role="status">{props.sentNote}</p>;
  if (props.siteUrl) {
    return (
      <a
        className={lead}
        href={props.siteUrl}
        target="_blank"
        rel="noopener noreferrer"
        onClick={onSend}
      >
        <Icon name="out" />
        {t('Откликнуться')}
      </a>
    );
  }
  const blocked =
    !props.inline && !props.onSite && !props.letter.approval.saved && !props.letter.draft.unordered;
  return (
    <Button
      variant="primary"
      icon={props.inline ? 'out' : 'send'}
      disabled={blocked || Boolean(props.hold)}
      onClick={onSend}
    >
      {t('Откликнуться')}
    </Button>
  );
}

function SendDock({
  props,
  onSend,
}: {
  readonly props: MobileApplyProps;
  readonly onSend: () => void;
}) {
  const note = pending(props);
  return (
    <div className={props.where ? 'ap-send is-own' : 'ap-send'}>
      {note ? (
        <p className={note.warn ? 'ap-note is-warn' : 'ap-note'}>
          {note.warn ? <Icon name="warn" /> : null}
          <span>{note.text}</span>
        </p>
      ) : null}
      {hasLeadPlace(props) ? <div className="ap-lead" ref={props.approveSlot} /> : null}
      {props.hold}
      <PrimaryDemoted.Provider value={hasLeadPlace(props)}>
        <SendButton props={props} onSend={onSend} />
      </PrimaryDemoted.Provider>
      {props.markSent}
    </div>
  );
}

/** Окно отклика на 390 (g06): одна страница, письмо, резюме, анкета и отправка — листами. */
export function MobileApply(props: MobileApplyProps) {
  const { shown: asked, show, close: leave } = useSheet(props.step, props.setStep);
  // g06s: отметка уже под кнопкой — листа отправки нет и по адресу `?step=send`: пустой лист
  // закрывал бы страницу и анкету под ним.
  const shown = props.markSent && asked === 'send' ? null : asked;
  // Esc при открытом «Что поменять» закрывает его, а не лист письма.
  const close = props.variants.wishOpen ? () => {} : leave;
  const sendOpened = useOpened(shown === 'send');
  // B1015: письма ещё нет — нажатие заказывает его и открывает, отправка после одобрения.
  const apply = () =>
    props.letter.draft.unordered
      ? (props.letter.draft.order?.(), show('letter'))
      : (props.onApply(), props.markSent ? undefined : show('send'));
  const sheet = (step: ApplyStep, body: ReactNode) => (
    <MobileSheet open={shown === step} title={SHEET_TITLES[step]} onClose={close}>
      {body}
    </MobileSheet>
  );
  return (
    <>
      {props.facts}
      {props.inline ? (
        <InlineBlocks props={props} />
      ) : (
        <>
          <Materials props={props} show={show} />
          <Questions props={props} show={show} />
        </>
      )}
      <ActionDock kind="auto" primary={<SendDock props={props} onSend={apply} />} />
      {props.inline ? null : (
        <>
          {sheet('letter', props.letterBody)}
          {sheet('resume', props.resumeSeen ? props.resumeBody : null)}
          {sheet('form', shown === 'form' ? props.formBody : null)}
        </>
      )}
      {sheet('send', sendOpened ? props.sendBody : null)}
    </>
  );
}
