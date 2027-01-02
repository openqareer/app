import { rich } from '../../i18n/rich';
import { interfaceLocale, t } from '../../../../shared/i18n/t';
import { useCallback, useState, type ReactNode } from 'react';
import type { StarStoryView } from '../../../../shared/starStories';
import { trainingCase, trainingCaseLabel } from '../../../../server/domain/trainingCase';
import { SYSTEM_DESIGN_TIME_LIMIT_MINUTES } from '../../../../server/domain/systemDesignTask';
import { Button, Icon, InfoTip, Link, StatusLine } from '../kit';
import { useAsync } from '../responses/data/useAsync';
import { buildNodePath } from '../routes';
import { useNarrowScreen } from '../career/useNarrowScreen';
import { useMockupLayout } from '../companies/useMockupLayout';
import { PlainState } from './PlainState';
import { useScreenChrome } from '../shell/ShellContext';
import { useInterviewRecording } from '../voice/recordingFeature';
import { AnswerDialog, type AnswerDraft } from './AnswerDialog';
import { recordsInterviewInApp } from './data/recordingBridge';
import { loadPrep, putStarPrep, type PrepData, type SalaryFloor } from './data/prepApi';
import {
  buildPrepRows,
  GENERIC_QUESTIONS,
  paragraphsFromStory,
  paragraphsFromText,
  prepHeadline,
  questionsTip,
  salaryTip,
  replaceQuestionParagraphs,
  salaryAnswer,
  type PrepParagraph,
  type PrepRow,
} from './model/prepModel';
import { buildMemo, type Memo } from './model/memoModel';
import { CompanyAbout, MemoCard, MemoLink } from './PrepAside';
import { InterviewHead, interviewMeta, interviewTitle, PrepSteps } from './PrepSteps';
import { WhenForm } from './WhenForm';
import { LoadingState } from './LoadingState';

const CURRENCY: Readonly<Record<string, string>> = { RUB: '₽', USD: '$', EUR: '€' };

function floorText(floor: SalaryFloor): string {
  // Неразрывные пробелы: сумма со знаком валюты не переносится по частям.
  const amount = new Intl.NumberFormat(interfaceLocale()).format(floor.amount).replace(/\s/g, '\u00a0');
  return t('от\u00a0{amount}\u00a0{sign}', { amount, sign: CURRENCY[floor.currency] ?? floor.currency });
}

/** 390 (галерея g24): та же мысль короче. */
function GenericNote() {
  const narrow = useMockupLayout();
  return <p className="note">{narrow ? t('Вопросы общие, по должности.') : GENERIC_QUESTIONS}</p>;
}

function Row({ row }: { readonly row: PrepRow }) {
  // 390 (макет g24): у вопроса без ответа только вопрос и метка.
  const narrow = useMockupLayout();
  return (
    <li className="row">
      <div>
        <div className="row-title">{row.title}</div>
        {narrow && !row.ready ? null : <div className="row-sub">{row.sub}</div>}
      </div>
      <span className={row.ready ? 'tag ok' : 'tag part'}>
        {row.ready ? t('готово') : t('нужен ответ')}
      </span>
    </li>
  );
}

/** Подсказка держится за последние слова (макет g24): одна на строку не переносится. */
function WithTail(props: {
  readonly text: string;
  readonly keep: number;
  readonly children: ReactNode;
}) {
  const words = props.text.split(' ');
  return (
    <>
      {`${words.slice(0, -props.keep).join(' ')} `}
      <span className="iv-tail">
        {`${words.slice(-props.keep).join(' ')} `}
        {props.children}
      </span>
    </>
  );
}

function SalaryRow(props: { readonly floor: SalaryFloor; readonly vacancyPay: string | null }) {
  return (
    <li className="row">
      <div>
        <div className="row-title">{t('Ожидания по зарплате')}</div>
        <div className="row-sub">
          <WithTail text={salaryAnswer(floorText(props.floor), props.vacancyPay)} keep={2}>
            <InfoTip
              label={salaryTip(props.vacancyPay)}
              text={salaryTip(props.vacancyPay)}
              generated
            />
          </WithTail>
        </div>
      </div>
      <span className="tag ok">{t('готово')}</span>
    </li>
  );
}

/** Тренировка по роли и вакансии отклика (I3). */
function PracticeRow({ response }: { readonly response: PrepData['response'] }) {
  const { vacancy } = response;
  const narrow = useMockupLayout();
  const label =
    trainingCaseLabel(
      trainingCase({ vacancyTitle: vacancy?.title ?? '', description: vacancy?.description }),
    );
  return (
    <li className="row">
      <div>
        <div className="row-title">
          {narrow ? t('Пробное интервью') : t('Пробное интервью · тема {label}', { label })}
        </div>
        <div className="row-sub">
          {label} ·{' '}
          {rich(t('<b>{minutes}</b> {minutes, plural, one {минута} few {минуты} many {минут} other {минуты}}', { minutes: SYSTEM_DESIGN_TIME_LIMIT_MINUTES }), { b: (text) => <span className="num">{text}</span> })}
        </div>
      </div>
      <Link className="btn is-quiet" to={buildNodePath('i03', { responseId: response.id })}>
        {t('Тренировка')}
      </Link>
    </li>
  );
}

/** Запись для разбора (I4): в .app — запись звонка, в браузере — загрузка файла. */
function RecordingRow({ responseId }: { readonly responseId: string }) {
  if (useInterviewRecording() !== true) return null;
  const node = recordsInterviewInApp() ? 'i04b' : 'i04c';
  return (
    <li className="row">
      <div>
        <div className="row-title">{t('Запись интервью для разбора')}</div>
      </div>
      <Link className="btn is-quiet" to={buildNodePath(node, { responseId })}>
        {t('Как записать')}
      </Link>
    </li>
  );
}

function QuotaNote({ quota }: { readonly quota: PrepData['quota'] }) {
  if (!quota) return null;
  return (
    <p className="note num">
      {quota.limit === null || quota.remaining === null
        ? t('Пробные интервью: без лимита')
        : t('Пробные интервью: осталось {remaining} из {limit}', { remaining: quota.remaining, limit: quota.limit })}
    </p>
  );
}

function prepMemo(data: PrepData): Memo {
  return buildMemo({
    title: interviewTitle(data.response),
    meta: interviewMeta(data.response),
    questions: data.questions,
    paragraphs: data.paragraphs,
    floor: data.floor ? floorText(data.floor) : null,
    askThem: data.askThem,
  });
}

/** Ответ из истории или своими словами: абзацы этого вопроса заменяются, остальные остаются. */
function useAnswer(data: PrepData, onSaved: (next: PrepData) => void) {
  const [question, setQuestion] = useState<PrepRow | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<AnswerDraft>({});
  async function save(own: readonly PrepParagraph[] | null) {
    if (!question || !own) return;
    setSaving(true);
    setError(null);
    try {
      const saved = await putStarPrep(
        data.response.id,
        replaceQuestionParagraphs(data.paragraphs, question.id, own),
      );
      onSaved({ ...data, paragraphs: saved });
      setQuestion(null);
    } catch {
      setError(t('Ответ не сохранился. Попробуйте ещё раз.'));
    } finally {
      setSaving(false);
    }
  }
  const open = (row: PrepRow | null) => {
    setError(null);
    setDraft({});
    setQuestion(row);
  };
  const pick = (story: StarStoryView) =>
    save(question ? paragraphsFromStory(question.id, story) : null);
  const write = (text: string) => save(question ? paragraphsFromText(question.id, text) : null);
  return { question, saving, error, draft, pick, write, open };
}

function PrepActions(props: {
  readonly responseId: string;
  readonly next: PrepRow | null;
  readonly onPrepare: (row: PrepRow) => void;
}) {
  const { next } = props;
  return (
    <div className="actions">
      {next ? (
        <Button variant="primary" onClick={() => props.onPrepare(next)}>
          {t('Подготовить ответ')}
        </Button>
      ) : null}
      <Link className="btn" to={buildNodePath('i02', { responseId: props.responseId })}>
        {t('Пробное интервью')}
      </Link>
    </div>
  );
}

function answerDialog(
  answer: ReturnType<typeof useAnswer>,
  stories: PrepData['stories'],
  inline: boolean,
) {
  return answer.question ? (
    <AnswerDialog
      inline={inline}
      question={answer.question}
      stories={stories}
      saving={answer.saving}
      error={answer.error}
      draft={answer.draft}
      onPick={(story) => void answer.pick(story)}
      onWrite={(text) => void answer.write(text)}
      onClose={() => answer.open(null)}
    />
  ) : null;
}

function PrepList(props: { readonly data: PrepData; readonly rows: readonly PrepRow[] }) {
  const { data } = props;
  return (
    <>
      <ul className="rows exp-rows">
        {props.rows.map((row) => (
          <Row key={row.id} row={row} />
        ))}
        {data.floor ? <SalaryRow floor={data.floor} vacancyPay={data.vacancyPay} /> : null}
      </ul>
      {/* Макет g24: пробное и запись — отдельным списком под чертой. */}
      <ul className="rows exp-rows iv-more" aria-label={t('Ещё к интервью')}>
        <PracticeRow response={data.response} />
        <RecordingRow responseId={data.response.id} />
      </ul>
    </>
  );
}

function PrepLead({
  data,
  onSaved,
}: {
  readonly data: PrepData;
  readonly onSaved: (next: PrepData) => void;
}) {
  const rows = buildPrepRows(data.questions, data.paragraphs, data.stories);
  const total = rows.length + (data.floor ? 1 : 0);
  const ready = rows.filter((row) => row.ready).length + (data.floor ? 1 : 0);
  const next = rows.find((row) => !row.ready) ?? null;
  const answer = useAnswer(data, onSaved);
  const narrow = useMockupLayout();
  const dialog = answerDialog(answer, data.stories, narrow);
  const [memoOpen, setMemoOpen] = useState(false);
  if (narrow && dialog) return dialog;
  const memo = prepMemo(data);
  const lead = (
    <section className="lead" aria-labelledby="iv-title">
      <div className="lead-head">
        <h2 className="lead-title is-long" id="iv-title">
          <WithTail text={prepHeadline(ready, total)} keep={1}>
            <InfoTip
              label={questionsTip(data.fromDescription)}
              text={questionsTip(data.fromDescription)}
              generated
            />
          </WithTail>
        </h2>
      </div>
      <PrepActions responseId={data.response.id} next={next} onPrepare={answer.open} />
      <MemoLink memo={memo} open={memoOpen} onOpen={setMemoOpen} />
      <PrepList data={data} rows={rows} />
      <QuotaNote quota={data.quota} />
      {data.fromDescription === 0 ? <GenericNote /> : null}
      {dialog}
    </section>
  );
  return (
    <>
      {lead}
      {narrow && memoOpen ? <MemoCard memo={memo} /> : null}
    </>
  );
}

function AskThem({ questions }: { readonly questions: readonly string[] }) {
  if (questions.length === 0) return null;
  return (
    <section className="mod" aria-labelledby="ask-title">
      <h2 className="mod-title" id="ask-title">
        {t('Спросите сами')}
      </h2>
      <ul className="change">
        {questions.map((question) => (
          <li key={question}>
            <Icon name="question" />
            {question}
          </li>
        ))}
      </ul>
    </section>
  );
}

function PrepBody(props: { readonly data: PrepData; readonly onSaved: (next: PrepData) => void }) {
  return (
    <>
      <div className="col">
        <PrepLead data={props.data} onSaved={props.onSaved} />
      </div>
      <div className="col">
        <CompanyAbout facts={props.data.company} />
        <AskThem questions={props.data.askThem} />
      </div>
    </>
  );
}

function Waiting({
  error,
  onRetry,
}: {
  readonly error: string | null;
  readonly onRetry: () => void;
}) {
  if (error) {
    return (
      <StatusLine
        state="err"
        text={error}
        action={
          <Button size="sm" onClick={onRetry}>
            {t('Повторить')}
          </Button>
        }
      />
    );
  }
  return <LoadingState card text={t('Готовим вопросы…')} />;
}

function NoInterview({ responseId }: { readonly responseId: string }) {
  const narrow = useNarrowScreen();
  const mockup = useMockupLayout();
  // Чужой адрес — не то же, что «next» без интервью.
  if (narrow && responseId !== 'next') return <PlainState dim text={t('Такого отклика нет.')} />;
  // 390 (макет g24n): карточка с заголовком и главной кнопкой над меню вместо строки состояния.
  if (mockup) {
    return (
      <section className="lead iv-none" aria-labelledby="iv-none-title">
        <h2 className="lead-title is-long" id="iv-none-title">
          {narrow
            ? t('Интервью пока не назначено')
            : t('Интервью пока не назначено ни по одному отклику')}
        </h2>
        <div className="actions">
          <Link className="btn is-primary" to={buildNodePath('o01')}>
            {t('К откликам')}
          </Link>
        </div>
      </section>
    );
  }
  return (
    <StatusLine
      state="wait"
      text={t('Интервью пока не назначено ни по одному отклику.')}
      action={
        <Link className="row-act" to={buildNodePath('o01')}>
          {t('К откликам')}
        </Link>
      }
    />
  );
}

/** «Подготовка к интервью» (I1) и «Когда интервью?» (I1d). */
export function PrepScreen({ responseId }: { readonly responseId: string }) {
  const load = useCallback((signal: AbortSignal) => loadPrep(responseId, signal), [responseId]);
  const { state, reload, replaceData } = useAsync(load, t('Подготовка не загрузилась.'));
  const data = state.data;
  const id = data?.response.id ?? responseId;
  const scheduled = Boolean(data?.response.nearestInterview);
  // На I1 мобильные отступы плотные (`data-mtight`), на I1d — обычные, как в макетах.
  useScreenChrome({ rootData: data && !scheduled ? {} : { mtight: '1' } });
  return (
    <>
      <PrepSteps responseId={id} current="prep" />
      <div
        className={data && !scheduled ? 'page' : 'page two'}
        data-b640-node={data && !scheduled ? 'i01d' : 'i01'}
        data-b640-section="interview"
      >
        {data ? <InterviewHead response={data.response} /> : null}
        {state.status === 'ready' && data === null ? <NoInterview responseId={responseId} /> : null}
        {data && scheduled ? <PrepBody data={data} onSaved={replaceData} /> : null}
        {data && !scheduled ? <WhenForm responseId={data.response.id} onCreated={reload} /> : null}
        {!data && state.status !== 'ready' ? (
          <Waiting error={state.status === 'error' ? state.error : null} onRetry={reload} />
        ) : null}
      </div>
    </>
  );
}
