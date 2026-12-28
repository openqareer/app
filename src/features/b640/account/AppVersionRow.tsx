import { t } from '../../../../shared/i18n/t';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { installedAppVersion } from '../../appUpdate/appUpdateBridge';
import type { AppUpdateStatusData } from '../../appUpdate/appUpdateTypes';
import { desktopUpdater, type CheckOutcome } from '../../appUpdate/useDesktopUpdater';
import { Icon } from '../kit/Icon';
import { ResultLine, StatusLine } from '../kit/ResultLine';
import { useIsMobile } from '../kit/useMediaQuery';
import { appBuildLine } from './appBuild';
import { ErrorLine } from './parts';
import { ErrorCard } from './states';

/** Версия, которую на самом деле запускает .app; до ответа — версия сборки фронтенда. */
function useInstalledVersion(): string {
  const [version, setVersion] = useState(__APP_VERSION__);
  useEffect(() => {
    let active = true;
    installedAppVersion().then(
      (value) => active && value && setVersion(value),
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, []);
  return version;
}

interface UpdateLineProps {
  readonly status: AppUpdateStatusData;
  readonly outcome: CheckOutcome | null;
  readonly onCheck: () => void;
}

/** Перезапуск не состоялся: причина и кнопка в полосе над страницей, здесь второй кнопки нет. */
function ReadyLine({ status }: { readonly status: AppUpdateStatusData }) {
  return (
    <StatusLine
      state="ok"
      text={t('Версия {next} установится при перезапуске', { next: status.info.version })}
      action={
        status.errorMessage ? null : (
          <button className="res-act" type="button" onClick={desktopUpdater.actions.onRestart}>
            {t('Перезапустить')}
          </button>
        )
      }
    />
  );
}

/** Что сейчас с обновлением: найдено, загружается, ждёт перезапуска, сбой — или итог проверки. */
function UpdateLine({ status, outcome, onCheck }: UpdateLineProps) {
  const { actions } = desktopUpdater;
  const next = status.info.version;
  if (status.state === 'available') {
    return (
      <StatusLine
        state="ok"
        text={t('Есть версия {next}', { next })}
        action={
          <button className="res-act" type="button" onClick={actions.onInstall}>
            {t('Обновить')}
          </button>
        }
      />
    );
  }
  if (status.state === 'downloading') {
    return (
      <StatusLine
        state="wait"
        text={t('Загружаем версию {next} · {percent} %', { next, percent: status.info.progressPercent ?? 0 })}
      />
    );
  }
  if (status.state === 'ready') return <ReadyLine status={status} />;
  if (status.state === 'error') {
    return (
      <ErrorLine
        text={status.errorMessage ?? t('Обновление не установилось')}
        onRetry={actions.onRetryNow}
      />
    );
  }
  if (outcome === 'failed')
    return <ErrorLine text={t('Не удалось проверить обновления')} onRetry={onCheck} />;
  if (outcome === 'latest') return <ResultLine text={t('У вас последняя версия')} />;
  return null;
}

function CheckButton({ busy, onCheck }: { readonly busy: boolean; readonly onCheck: () => void }) {
  const mobile = useIsMobile();
  return (
    <div className="set-r">
      <button
        className="btn is-sm"
        type="button"
        disabled={busy}
        aria-busy={busy || undefined}
        onClick={onCheck}
      >
        {mobile ? <Icon name="refresh" /> : null}
        {t('Проверить обновления')}
      </button>
    </div>
  );
}

/** n06 в приложении: настоящая версия и правда об обновлении (B771). */
export function AppVersionRow() {
  const version = useInstalledVersion();
  const mobile = useIsMobile();
  const status = useSyncExternalStore(
    desktopUpdater.subscribe,
    desktopUpdater.getStatus,
    desktopUpdater.getStatus,
  );
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<CheckOutcome | null>(null);
  async function check() {
    setBusy(true);
    setOutcome(await desktopUpdater.check());
    setBusy(false);
  }
  const idle = status.state === 'idle';
  const checkFailed = mobile && idle && outcome === 'failed';
  const row = (
    <li className="set-row">
      <div className="set-l">
        <span className="set-t">
          {mobile ? t('Версия {version}', { version }) : appBuildLine(version, __APP_COMMIT__, __APP_BUILD_DATE__)}
        </span>
        {checkFailed ? null : (
          <UpdateLine status={status} outcome={outcome} onCheck={() => void check()} />
        )}
      </div>
      {idle ? <CheckButton busy={busy} onCheck={() => void check()} /> : null}
    </li>
  );
  return (
    <>
      {row}
      {checkFailed ? (
        <li className="stx-li">
          <ErrorCard text={t('Не удалось проверить обновления')} onRetry={() => void check()} />
        </li>
      ) : null}
    </>
  );
}
