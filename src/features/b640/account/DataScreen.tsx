import { t } from '../../../../shared/i18n/t';
import { useState, useEffect, useRef } from 'react';
import {
  getAccountCapabilityConsents,
  grantAccountCapabilityConsent,
  revokeAccountCapabilityConsent,
} from '../../account/accountCapabilityConsentApi';
import {
  getCandidateAutomation,
  pauseCandidateAutomation,
  resumeCandidateAutomation,
} from '../../automation/automationApi';
import { exportCandidateData } from '../../coach/coachApi';
import { getSearchConsent } from '../../vacancies/recruiterContactsApi';
import {
  CAPABILITY_CONSENT_CURRENT_VERSION,
  capabilityConsentDocument,
  isAutoMandateOutdated,
  type CandidateCapability,
} from '../../legal/capabilityConsents';
import { triggerFileDownload } from '../../resume/resumeExport';
import { isTauriEnvironment } from '../../../services/desktop/desktopBridge';
import { Dialog } from '../kit/Dialog';
import { useIsMobile } from '../kit';
import { Icon } from '../kit/Icon';
import { ResultLine } from '../kit/ResultLine';
import { buildNodePath, type B640Node } from '../routes';
import { Link } from '../shell/Link';
import { AccountDeletionRow } from './AccountDeletion';
import { getAccountDeletion, type AccountDeletion } from './accountDeletionApi';
import { countScheduledPosts } from '../platforms/linkedin/linkedinQueueApi';
import { useHhOffered } from '../profile/hhOffer';
import {
  ConsentDialog,
  ConsentItems,
  ConsentSwitch,
  ConsentTitle,
  RenewConsent,
  useAction,
} from './consentParts';
import {
  automationLine,
  canRenewConsent,
  CONSENT_ROWS,
  grantedVersions,
  type AutomationState,
  type ConsentRow,
} from './dataModel';
import { SearchConsentRow } from './SearchConsentRow';
import { ErrorCard } from './states';
import { EmployerRepliesRow, useEmployerRepliesShown } from './EmployerRepliesRow';
import { ErrorLine, SettingsPage, useLoad, type Load, SectionError } from './parts';

/** Действующие согласия и принятая версия каждого. */
type GrantedVersions = Partial<Readonly<Record<CandidateCapability, string>>>;

interface AccountData {
  /** Согласия, которые сейчас действуют. */
  readonly granted: GrantedVersions;
  /** «Вы в поиске» (B263); `null` — не прочиталось: строка с ошибкой и «Повторить». */
  readonly searchConsent: boolean | null;
  /** Автоотклики; `null` — состояние не прочиталось. */
  readonly automation: AutomationState | null;
  /** Удаление аккаунта; `undefined` — состояние не прочиталось, группы нет. */
  readonly deletion: AccountDeletion | null | undefined;
}

/** Пауза «Остановить всё» ставится на предельный срок: снимает её сам кандидат. */
const STOP_DAYS = 365;

async function loadData(): Promise<AccountData> {
  const [consents, searchConsent, automation, deletion, scheduledPosts] = await Promise.all([
    getAccountCapabilityConsents(),
    getSearchConsent().then(
      (consent) => consent.granted,
      () => null,
    ),
    getCandidateAutomation().catch(() => null),
    getAccountDeletion().catch(() => undefined),
    countScheduledPosts().catch(() => 0),
  ]);
  const granted = grantedVersions(consents);
  return {
    granted,
    searchConsent,
    automation: automation
      ? {
          enabled: automation.settings.enabled,
          pausedUntil: automation.settings.pausedUntil,
          emergencyPaused: automation.schedulerRuntime?.emergencyPaused === true,
          scheduledPosts,
          mandateOutdated: Boolean(automation.autoApply) && isAutoMandateOutdated(granted.actions_on_behalf),
        }
      : null,
    deletion,
  };
}

function Group({ title, children }: { readonly title: string; readonly children: React.ReactNode }) {
  return (
    <section className="set-group" aria-label={title}>
      <h2 className="set-h">{title}</h2>
      <ul className="set-list">{children}</ul>
    </section>
  );
}

interface RevokeDialogProps {
  readonly row: ConsentRow;
  readonly open: boolean;
  readonly busy: boolean;
  readonly failed: boolean;
  readonly onRevoke: () => void;
  readonly onClose: () => void;
}

/** Подтверждение отзыва согласия, с которым стираются данные. */
function RevokeDialog({ row, open, busy, failed, onRevoke, onClose }: RevokeDialogProps) {
  if (!row.revokeWarning) return null;
  return (
    <Dialog open={open} title={row.revokeWarning.title} onClose={onClose}>
      <p className="c5-lead">{row.revokeWarning.text}</p>
      {failed ? <ErrorLine text={t('Согласие не отозвано')} /> : null}
      <div className="actions">
        <button className="btn is-danger" type="button" disabled={busy} aria-busy={busy || undefined} onClick={onRevoke}>
          {t('Отозвать')}
        </button>
        <button className="btn" type="button" onClick={onClose}>
          {t('Отмена')}
        </button>
      </div>
    </Dialog>
  );
}

interface ConsentProps {
  readonly row: ConsentRow;
  /** Принятая версия; нет — согласие не дано. */
  readonly grantedVersion: string | undefined;
  readonly onChanged: () => void;
}

/** Принятый текст согласия; пока согласие не дано, читать нечего. */
function acceptedText(capability: CandidateCapability, versionId: string | undefined) {
  if (versionId === undefined) return undefined;
  return {
    title: capabilityConsentDocument(capability, versionId).title,
    body: <ConsentItems capability={capability} versionId={versionId} />,
  };
}

/** Окна строки согласия и запросы на выдачу и отзыв. */
function useConsentRow(row: ConsentRow, granted: boolean, onChanged: () => void) {
  const [asking, setAsking] = useState(false);
  const [revoking, setRevoking] = useState(false);
  const { busy, failed, run } = useAction(() => {
    setAsking(false);
    setRevoking(false);
    onChanged();
  });
  const grant = () =>
    run(() =>
      grantAccountCapabilityConsent(row.capability, CAPABILITY_CONSENT_CURRENT_VERSION[row.capability], {
        renew: granted,
      }),
    );
  const revoke = () => run(() => revokeAccountCapabilityConsent(row.capability));
  const toggle = (checked: boolean) => {
    if (checked) return setAsking(true);
    // Отзыв, который стирает данные, идёт только через подтверждение.
    return row.revokeWarning ? setRevoking(true) : revoke();
  };
  return { asking, setAsking, revoking, setRevoking, busy, failed, grant, revoke, toggle };
}

/** `?consent=…` из «Откликов»: строка на экране, фокус на её первой кнопке (B965). */
function useAskedConsent(capability: CandidateCapability) {
  const place = useRef<HTMLLIElement>(null);
  useEffect(() => {
    const asked = new URLSearchParams(window.location.search).get('consent');
    if (asked !== capability || !place.current) return;
    const target = place.current.querySelector<HTMLElement>('.set-renew') ?? place.current.querySelector<HTMLElement>('input');
    place.current.scrollIntoView({ block: 'center' });
    target?.focus({ preventScroll: true });
  }, [capability]);
  return place;
}

/** Согласие: отзыв — переключателем, выдача — после текста согласия в окне. */
function Consent({ row, grantedVersion, onChanged }: ConsentProps) {
  const granted = grantedVersion !== undefined;
  const { asking, setAsking, revoking, setRevoking, busy, failed, grant, revoke, toggle } =
    useConsentRow(row, granted, onChanged);
  const place = useAskedConsent(row.capability);
  const mobile = useIsMobile();
  const renew = canRenewConsent(row.capability, grantedVersion) ? (
    <RenewConsent busy={busy} onOpen={() => setAsking(true)} />
  ) : null;
  return (
    <li className="set-row" ref={place}>
      <div className="set-l">
        <ConsentTitle title={row.title} doc={acceptedText(row.capability, grantedVersion)} />
        <span className="set-v">{row.line}</span>
        {mobile ? renew : null}
        {failed && !asking && !revoking ? <ErrorLine text={t('Не сохранилось')} /> : null}
      </div>
      <ConsentSwitch
        label={row.title}
        checked={granted}
        disabled={busy}
        onChange={toggle}
        action={mobile ? null : renew}
      />
      <RevokeDialog
        row={row}
        open={revoking}
        busy={busy}
        failed={failed}
        onRevoke={revoke}
        onClose={() => setRevoking(false)}
      />
      <ConsentDialog
        capability={row.capability}
        open={asking}
        busy={busy}
        failed={failed}
        onGrant={grant}
        onClose={() => setAsking(false)}
      />
    </li>
  );
}

interface StopDialogProps {
  readonly open: boolean;
  readonly busy: boolean;
  readonly failed: boolean;
  readonly onStop: () => void;
  readonly onClose: () => void;
}

/** N5c: подтверждение «Остановить всё». */
function StopDialog({ open, busy, failed, onStop, onClose }: StopDialogProps) {
  const mobile = useIsMobile();
  // B845: кому hh.ru не предлагают, о его автооткликах не пишем.
  const hh = useHhOffered();
  const consequence = hh
    ? t('Остановятся автоотклики на hh.ru и публикации в LinkedIn.')
    : t('Остановятся публикации в LinkedIn.');
  return (
    <Dialog open={open} title={t('Остановить всё?')} className={mobile ? 'acc-sheet dlx-sheet' : undefined} onClose={onClose}>
      <p className={mobile ? 'scx-dl' : 'c5-lead'}>{consequence}</p>
      {failed ? <ErrorLine text={t('Остановить не получилось')} /> : null}
      <div className={mobile ? 'acc-sheet-acts' : 'actions'}>
        <button
          className={mobile ? 'btn is-danger' : 'btn is-primary'}
          type="button"
          disabled={busy}
          aria-busy={busy || undefined}
          onClick={onStop}
        >
          {mobile ? null : <Icon name="pause" />}
          {t('Остановить всё')}
        </button>
        <button className={mobile ? 'cnx-keep' : 'btn'} type="button" onClick={onClose}>
          {t('Отмена')}
        </button>
      </div>
    </Dialog>
  );
}

/** Выключенные действия включают над списком откликов — туда и ведёт строка (B774). */
function SetUpAutomation() {
  return (
    <div className="set-r">
      <Link className="btn is-sm" to={buildNodePath('o01')} aria-label={t('Настроить автоотклики')}>
        {t('Настроить')}
      </Link>
    </div>
  );
}

/** «Действия от вашего имени»: остановить всё с подтверждением (N5c) и возобновить. */
function Automation({
  state,
  replies,
  onChanged,
}: {
  readonly state: AutomationState | null;
  /** B947: поручение отвечать работодателям — первая строка группы. */
  readonly replies: React.ReactNode;
  readonly onChanged: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const { busy, failed, run } = useAction(() => {
    setAsking(false);
    onChanged();
  });
  const line = state ? automationLine(state) : null;
  return (
    <Group title={t('Действия от вашего имени')}>
      {replies}
      {line ? (
        // Выключенные действия на 1440 в макете блока не имеют: включают их в «Откликах».
        <li className="set-row" data-auto={line.off ? 'off' : undefined}>
          <div className="set-l">
            <span className="set-t">{t('Автоотклики и публикации в LinkedIn')}</span>
            <span className="set-v">{line.text}</span>
            {failed && !asking ? <ErrorLine text={t('Не получилось')} /> : null}
          </div>
          {line.action ? (
            <div className="set-r">
              <button
                className="btn is-line"
                type="button"
                disabled={busy}
                onClick={() => (line.action === 'stop' ? setAsking(true) : run(resumeCandidateAutomation))}
              >
                {line.action === 'stop' ? t('Остановить всё') : t('Возобновить')}
              </button>
            </div>
          ) : null}
          {line.off ? <SetUpAutomation /> : null}
        </li>
      ) : null}
      <StopDialog
        open={asking}
        busy={busy}
        failed={failed}
        onStop={() => run(() => pauseCandidateAutomation(STOP_DAYS))}
        onClose={() => setAsking(false)}
      />
    </Group>
  );
}

const EXPORT_FILE = 'openqareer-candidate-export.json';

/** Сохраняет выгрузку; `false` — в приложении окно сохранения закрыли без файла. */
async function downloadExport(): Promise<boolean> {
  const data = await exportCandidateData();
  const path = await triggerFileDownload(EXPORT_FILE, JSON.stringify(data, null, 2), 'application/json;charset=utf-8');
  return path !== null || !isTauriEnvironment();
}

interface ExportState {
  readonly busy: boolean;
  readonly failed: boolean;
  readonly done: boolean;
}

/** Подпись строки выгрузки; на телефоне она же показывает ход и итог (g39z). */
function exportLine(mobile: boolean, { busy, done }: ExportState): string {
  if (!mobile) return t('Файл JSON со всеми данными профиля, откликов и дневника');
  if (busy) return t('Выгрузка готовится');
  return done ? t('Файл сохранён: {file}', { file: EXPORT_FILE }) : t('Файл JSON');
}

function ExportRow({ state, onSave }: { readonly state: ExportState; readonly onSave: () => void }) {
  const mobile = useIsMobile();
  const { busy, failed, done } = state;
  return (
    <li className="set-row">
      <div className="set-l">
        <span className="set-t">{t('Выгрузка данных')}</span>
        <span className="set-v" role={mobile ? 'status' : undefined}>
          {exportLine(mobile, state)}
        </span>
        {busy && !mobile ? (
          <p className="st-var-line" role="status">
            <Icon name="clock" />
            <span>{t('Выгрузка готовится')}</span>
          </p>
        ) : null}
        {failed && !mobile ? <ErrorLine text={t('Выгрузка не получилась')} /> : null}
        {done && !busy && !mobile ? <ResultLine text={t('Файл сохранён')} /> : null}
      </div>
      <div className="set-r">
        <button className="btn is-line" type="button" disabled={busy} onClick={onSave}>
          <Icon name="download" />
          {mobile && done && !busy ? t('Скачать ещё раз') : t('Скачать мои данные')}
        </button>
      </div>
    </li>
  );
}

/** «Ваши данные»: выгрузка файлом; ожидание, ошибка и результат — на месте строки. */
function Export({ children }: { readonly children: React.ReactNode }) {
  const mobile = useIsMobile();
  const [done, setDone] = useState(false);
  const { busy, failed, run } = useAction(() => undefined);
  const save = () => run(async () => setDone(await downloadExport()));
  return (
    <>
      <Group title={t('Ваши данные')}>
        <ExportRow state={{ busy, failed, done }} onSave={save} />
        {children}
      </Group>
      {failed && mobile ? <ErrorCard text={t('Выгрузка не получилась')} onRetry={save} /> : null}
    </>
  );
}

function Sections({ data, load }: { readonly data: AccountData; readonly load: Load<AccountData> }) {
  const idle = data.automation !== null && automationLine(data.automation).off === true;
  const repliesGranted = data.granted.employer_replies !== undefined;
  const replies = useEmployerRepliesShown(repliesGranted);
  return (
    <>
      <Group title={t('На что вы дали согласие')}>
        <SearchConsentRow granted={data.searchConsent} onChanged={load.retry} />
        {CONSENT_ROWS.map((row) => (
          <Consent
            key={row.capability}
            row={row}
            grantedVersion={data.granted[row.capability]}
            onChanged={load.retry}
          />
        ))}
      </Group>
      {data.automation || replies ? (
        <Automation
          state={data.automation}
          onChanged={load.retry}
          replies={
            <EmployerRepliesRow
              granted={repliesGranted}
              onChanged={load.retry}
            />
          }
        />
      ) : null}
      <Export>
        {data.deletion !== undefined ? <AccountDeletionRow initial={data.deletion} idle={idle} /> : null}
      </Export>
    </>
  );
}

/** n05 «Согласия и данные»: согласия, «Остановить всё», выгрузка данных, удаление аккаунта. */
export function DataScreen({ node }: { readonly node: B640Node }) {
  const load = useLoad(loadData);
  return (
    <SettingsPage node={node} heading={t('Согласия и данные')} busy={load.state === 'loading'}>
      {load.state === 'error' ? <SectionError text={t('Раздел не загрузился')} onRetry={load.retry} /> : null}
      {load.state === 'ready' ? <Sections data={load.data} load={load} /> : null}
    </SettingsPage>
  );
}
