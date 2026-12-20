import { rich } from '../../i18n/rich';
import { t } from '../../../../shared/i18n/t';
import { useState } from 'react';
import type {
  DebriefLine,
  DebriefMetrics,
  DebriefQuestion,
} from '../../../../server/domain/interviewDebrief';
import { useMockupLayout } from '../companies/useMockupLayout';
import { Icon, Link } from '../kit';
import { buildNodePath } from '../routes';
import { clock, durationText, shareParts, speakerLabel } from './model/debriefModel';
import { MeterFill } from './MeterFill';

/** Числа внутри строки — табличными цифрами. */
const NUMBER = { b: (text: string) => <span className="num">{text}</span> };
const lineId = (ms: number) => `t-${Math.floor(ms / 1000)}`;

/** 390 (макет g24): доля крупно с полосой, темп и паузы двумя колонками. */
function ShareStats({ parts }: { readonly parts: ReturnType<typeof shareParts> }) {
  return (
    <div className="ir-share iv-stats">
      <span className="iv-stats-l">{t('Ваша доля речи')}</span>
      <b className="num">{parts.candidate}&nbsp;%</b>
      <span className="meter" role="img" aria-label={t('Ваша доля речи {candidate, plural, one {# процент} few {# процента} many {# процентов} other {# процента}}', { candidate: parts.candidate ?? 0 })}>
        <MeterFill percent={parts.candidate ?? 0} />
      </span>
      <span className="iv-stats-l">
        {rich(t('интервьюер <b>{percent}\u00a0%</b>', { percent: parts.interviewer }), NUMBER)}
      </span>
      <dl>
        <div>
          <dt>{t('Темп')}</dt>
          <dd>
            <span className="num">{parts.tempo}</span>
            <span className="iv-stats-u">{t('слов в минуту')}</span>
          </dd>
        </div>
        <div>
          <dt>{t('Пауз дольше 3 с')}</dt>
          <dd className="num">{parts.pauses}</dd>
        </div>
      </dl>
    </div>
  );
}

/** Доля речи, темп и паузы; без разделения голосов — только темп и паузы. */
export function ShareLine({ metrics }: { readonly metrics: DebriefMetrics }) {
  const parts = shareParts(metrics);
  const narrow = useMockupLayout();
  const pace = (
    <>
      {rich(
        t('темп <b>{tempo}</b> слов в минуту · пауз дольше 3 с: <b>{pauses}</b>', {
          tempo: parts.tempo,
          pauses: parts.pauses,
        }),
        NUMBER,
      )}
    </>
  );
  if (parts.candidate === null) {
    return (
      <div className="ir-share">
        <span>{pace}</span>
      </div>
    );
  }
  if (narrow) return <ShareStats parts={parts} />;
  return (
    <div className="ir-share">
      <span>
        {rich(
          t('Ваша доля речи <strong>{candidate}\u00a0%</strong> · интервьюер <b>{interviewer}\u00a0%</b>', {
            candidate: parts.candidate,
            interviewer: parts.interviewer,
          }),
          { ...NUMBER, strong: (text) => <b className="num">{text}</b> },
        )}{' '}
        · {pace}
      </span>
      <span className="meter" role="img" aria-label={t('Ваша доля речи {candidate, plural, one {# процент} few {# процента} many {# процентов} other {# процента}}', { candidate: parts.candidate ?? 0 })}>
        <MeterFill percent={parts.candidate} />
      </span>
    </div>
  );
}

/** 390 (макет g24d): «что поправить» в тексте вопроса, под ним метка и ссылка в одну строку. */
function QuestionResult(props: { readonly item: DebriefQuestion; readonly responseId: string }) {
  const { item } = props;
  const narrow = useMockupLayout();
  const tag = (
    <span className={item.prepared ? 'tag ok' : 'tag part'}>
      {item.prepared ? (narrow ? t('был готов') : t('было готово')) : t('нужен ответ')}
    </span>
  );
  const fix =
    !item.prepared && item.fix ? (
      <span className="row-sub">{t('Что поправить: {fix}', { fix: item.fix })}</span>
    ) : null;
  const link = fix ? (
    <Link
      className={narrow ? 'btn is-quiet' : 'row-act'}
      to={buildNodePath('i01', { responseId: props.responseId })}
    >
      {narrow ? null : <Icon name="plus" />}
      {t('Подготовить ответ')}
    </Link>
  ) : null;
  return (
    <div className="ir-q-body">
      <div>
        <div className="row-title">{item.question}</div>
        {item.summary ? <div className="row-sub">{item.summary}</div> : null}
        {narrow && fix ? <div>{fix}</div> : null}
      </div>
      {narrow ? (
        <div className="ir-act">
          {tag}
          {link}
        </div>
      ) : (
        <>
          {tag}
          {fix ? (
            <div className="ir-fix">
              {fix}
              {link}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function QuestionRow(props: {
  readonly item: DebriefQuestion;
  readonly responseId: string;
  readonly onOpenAt: () => void;
}) {
  const at = clock(props.item.atMs);
  return (
    <li className="ir-q">
      <a
        className="ir-ts"
        href={`#${lineId(props.item.atMs)}`}
        aria-label={t('Открыть расшифровку на {at}', { at })}
        onClick={props.onOpenAt}
      >
        {at}
      </a>
      <QuestionResult item={props.item} responseId={props.responseId} />
    </li>
  );
}

function Transcript(props: {
  readonly lines: readonly DebriefLine[];
  readonly durationMs: number;
  readonly interviewerName: string | null;
  readonly open: boolean;
  readonly onToggle: (open: boolean) => void;
}) {
  return (
    <details
      className="ir-tr"
      id="tr"
      open={props.open}
      onToggle={(event) => props.onToggle(event.currentTarget.open)}
    >
      <summary>
        <Icon name="down" />
        {t('Расшифровка · {duration}', { duration: durationText(props.durationMs) })}
      </summary>
      <ol className="rows">
        {props.lines.map((line) => {
          const who = speakerLabel(line.speaker, props.interviewerName);
          return (
            <li className="ir-seg" id={lineId(line.startMs)} key={`${line.startMs}-${line.text}`}>
              <span className="ir-ts">{clock(line.startMs)}</span>
              <span>
                {who ? <b>{who}:</b> : null} {line.text}
              </span>
            </li>
          );
        })}
      </ol>
    </details>
  );
}

/** Вопросы с временем и расшифровка: время открывает расшифровку на этой строке. */
export function DebriefQuestions(props: {
  readonly responseId: string;
  readonly questions: readonly DebriefQuestion[];
  readonly lines: readonly DebriefLine[];
  readonly metrics: DebriefMetrics;
  readonly interviewerName: string | null;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {props.questions.length > 0 ? (
        <ul className="rows exp-rows">
          {props.questions.map((item) => (
            <QuestionRow
              key={`${item.atMs}-${item.question}`}
              item={item}
              responseId={props.responseId}
              onOpenAt={() => setOpen(true)}
            />
          ))}
        </ul>
      ) : null}
      {props.lines.length > 0 ? (
        <Transcript
          lines={props.lines}
          durationMs={props.metrics.durationMs}
          interviewerName={props.interviewerName}
          open={open}
          onToggle={setOpen}
        />
      ) : null}
    </>
  );
}
