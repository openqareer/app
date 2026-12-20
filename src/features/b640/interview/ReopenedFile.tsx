import { t } from '../../../../shared/i18n/t';
import type { DebriefRecordingView } from '../../../../server/domain/interviewDebriefView';
import { useMockupLayout } from '../companies/useMockupLayout';
import { FilePick } from './FilePick';
import { MeterFill } from './MeterFill';
import { durationText, fileSize } from './model/debriefModel';

function Transcribing({ percent }: { readonly percent: number | null }) {
  const narrow = useMockupLayout();
  // Хода нет: на 390 остаётся тихая подпись, на широком — как раньше, ничего.
  if (percent === null) {
    return narrow ? (
      <p className="ls-state" role="status">
        <span>{t('Расшифровываем')}</span>
      </p>
    ) : null;
  }
  return (
    <div className="ir-prog">
      <span
        className="meter"
        role="progressbar"
        aria-label={t('Расшифровка')}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <MeterFill percent={percent} />
      </span>
      <span className="num">{t('Расшифровываем · {percent} %', { percent })}</span>
    </div>
  );
}

/** Файл уже на сервере (экран открыли заново): выбор другого — тихой ссылкой, как в макете. */
export function ReopenedFile(props: {
  readonly recording: DebriefRecordingView;
  readonly transcribing: boolean;
  readonly onPick: (file: File) => void;
}) {
  const { file, durationMs, progress, status } = props.recording;
  const pick = <FilePick label={t('Другой файл')} quiet onPick={props.onPick} />;
  // Все части готовы, делятся голоса: «100 %» под «Расшифровываем» не показываем.
  const percent = status === 'ready' ? null : (progress?.percent ?? null);
  const running = props.transcribing ? <Transcribing percent={percent} /> : null;
  if (!file) {
    return (
      <>
        <div className="actions">{pick}</div>
        {running}
      </>
    );
  }
  const meta = [durationMs ? durationText(durationMs) : null, fileSize(file.sizeBytes)]
    .filter(Boolean)
    .join(' · ');
  return (
    <div className="ir-file">
      <div className="row-title">{file.name}</div>
      <div className="row-sub">
        {meta} · {pick}
      </div>
      {running}
    </div>
  );
}
