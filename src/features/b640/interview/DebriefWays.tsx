import { t } from '../../../../shared/i18n/t';
import { isTauriEnvironment } from '../../../services/desktop/desktopBridge';
import { DESKTOP_DOWNLOAD_PATH, isWindowsSystem } from '../../site/DesktopDownload';
import { useMockupLayout } from '../companies/useMockupLayout';
import { Button, Icon, Link } from '../kit';
import { buildNodePath } from '../routes';

/** B817 (g24): способы разобрать интервью — в вебе два и ссылка на приложение, в .app три. */
export function DebriefWays(props: {
  readonly responseId: string;
  readonly recording: boolean;
  /** Есть готовая запись: на 390 в .app первым стоит «Разобрать запись» (g24x). */
  readonly onAnalyze?: () => void;
}) {
  const inApp = isTauriEnvironment();
  // Записи разговора в приложении для Windows нет: там способа «Записать» не показываем.
  const canRecord = props.recording && !isWindowsSystem();
  const narrow = useMockupLayout();
  const upload = buildNodePath('i04c', { responseId: props.responseId });
  const record = buildNodePath('i04b', { responseId: props.responseId });
  const toNotes = () => document.getElementById('db-note')?.focus();
  const ownWords = (
    <Button type="button" onClick={toNotes}>
      <Icon name="chat" />
      {t('Своими словами')}
    </Button>
  );
  if (narrow && inApp && props.recording && props.onAnalyze) {
    return <RecordedWays upload={upload} onAnalyze={props.onAnalyze} onOwnWords={toNotes} />;
  }
  return (
    <div className="debrief-ways" role="group" aria-label={t('Как разобрать интервью')}>
      {canRecord && inApp ? (
        <div className="actions">
          <Link className="btn is-primary" to={record}>
            <Icon name="mic" />
            {t('Записать в приложении')}
          </Link>
        </div>
      ) : null}
      {props.recording ? (
        <div className="actions">
          <Link className="btn" to={upload}>
            <Icon name="upload" />
            {t('Загрузить запись')}
          </Link>
        </div>
      ) : null}
      <div className="actions">{ownWords}</div>
      {canRecord && !inApp ? (
        <p>
          <a className="btn is-quiet" href={DESKTOP_DOWNLOAD_PATH} download>
            <Icon name="download" />
            {t('Записать в приложении')}
          </a>
        </p>
      ) : null}
    </div>
  );
}

function RecordedWays(props: {
  readonly upload: string;
  readonly onAnalyze: () => void;
  readonly onOwnWords: () => void;
}) {
  return (
    <div className="debrief-ways" role="group" aria-label={t('Как разобрать интервью')}>
      <div className="actions">
        <Button type="button" onClick={props.onAnalyze}>
          <Icon name="play" />
          {t('Разобрать запись')}
        </Button>
      </div>
      <div className="actions">
        <Link className="btn" to={props.upload}>
          <Icon name="upload" />
          {t('Загрузить файл')}
        </Link>
      </div>
      <div className="actions">
        <Button type="button" onClick={props.onOwnWords}>
          <Icon name="mic" />
          {t('Рассказать своими словами')}
        </Button>
      </div>
    </div>
  );
}
