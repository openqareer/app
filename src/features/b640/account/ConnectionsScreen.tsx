import { t } from '../../../../shared/i18n/t';
import { useEffect, useId, useRef, useState } from 'react';
import {
  getNotificationChannelStatus,
  type NotificationChannelStatus,
} from '../../account/notificationPreferencesApi';
import {
  disconnectConnection,
  getConnections,
  type CandidateConnection,
} from '../../coach/coachApi';
import { disconnectAndForgetSession } from '../../connections/connectionState';
import { resetConnectorSession } from '../../connections/connectorSession';
import { isTauriEnvironment } from '../../../services/desktop/desktopBridge';
import { Icon } from '../kit/Icon';
import { useIsMobile } from '../kit';
import { StatusLine } from '../kit/ResultLine';
import { useToast } from '../kit/Toast';
import { buildNodePath, type B640Node } from '../routes';
import { Link } from '../shell/Link';
import { useShell } from '../shell/ShellContext';
import { ConnectionImportToggle } from './ConnectionImportToggle';
import { ConnectionsIndex, PhoneActions } from './ConnectionsPhone';
import { HhConnectAction, hhImportMode } from './HhConnectAction';
import { HhRowResult, useHhRowActions } from './HhRowActions';
import { asksHhResumes } from './hhResumesLink';
import { getHhSessionState } from './hhSessionApi';
import { connectedCount, connectionLine, emailConfirmed, PLATFORM_NAME, updatedLine } from './model';
import { ErrorLine, SettingsPage, useLoad, SectionError } from './parts';
import { prefetch } from './prefetch';

interface Connections {
  readonly platforms: readonly CandidateConnection[];
  /** Канал Telegram; `null` — состояние не прочиталось или канала нет. */
  readonly telegram: NotificationChannelStatus['telegram'] | null;
  /** B690: вход в hh.ru истёк; признак не прочитался — считаем, что нет. */
  readonly hhExpired: boolean;
}

async function fetchConnections(): Promise<Connections> {
  const [platforms, channels, hhSession] = await Promise.all([
    getConnections(),
    getNotificationChannelStatus().catch(() => null),
    getHhSessionState().catch(() => null),
  ]);
  return {
    platforms,
    telegram: channels?.telegram.available ? channels.telegram : null,
    hhExpired: hhSession?.expired === true,
  };
}

/** B773: n03 читает подключения рядом с вопросом о сессии (`preload` раздела). */
export const connectionsRead = prefetch(fetchConnections);

type Platform = CandidateConnection['platform'];
const ORDER: readonly Platform[] = ['hh', 'linkedin'];

/** B845: площадку, которую сервер не предлагает (hh.ru вне России и СНГ), не показываем. */
const offeredRows = (connections: readonly CandidateConnection[]): CandidateConnection[] =>
  ORDER.flatMap((platform) =>
    connections.filter((item) => item.platform === platform && item.offered !== false),
  );

/** Закрывает меню и подтверждение по нажатию вне строки и по Esc. */
function useDismiss(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return undefined;
    const onClick = (event: MouseEvent) => {
      const target = event.target as Node;
      // Кнопка, открывшая подтверждение, уже убрана из строки: её нажатие — не «мимо».
      if (target.isConnected && !ref.current?.contains(target)) close();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      event.preventDefault();
      close();
    };
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, close]);
  return ref;
}

interface PlatformRowProps {
  readonly connection: CandidateConnection;
  readonly onDisconnected: () => void;
  readonly expired?: boolean;
  /** hh.ru в приложении: обновить профиль из резюме и сменить резюме откликов. */
  readonly onRefreshed?: () => void;
  /** hh.ru не подключён: подключение сохранено, строки перечитываются. */
  readonly onConnected?: () => void;
  /** Окно входа hh.ru открыто сразу: строку «Подключить» нажали в списке на телефоне. */
  readonly autoConnect?: boolean;
  /** Окно «Сменить резюме» открыто сразу: сюда пришли подтвердить резюме для автооткликов. */
  readonly autoChange?: boolean;
}

/** Пункты меню площадки в приложении: «Обновить сейчас»; у hh.ru ещё «Сменить резюме». */
interface HhMenuItems {
  readonly onRefresh: () => void;
  readonly onChange?: () => void;
  /** B704: вход истёк — вход заново вместо «Отключить» в строке. */
  readonly onConnect?: () => void;
}

interface ConfirmProps {
  readonly name: string;
  readonly busy: boolean;
  readonly failed: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

/** Подтверждение отключения на месте строки (макет N3f). */
function DisconnectConfirm({ name, busy, failed, onConfirm, onCancel }: ConfirmProps) {
  const titleId = useId();
  // Фокус переходит в подтверждение: кнопка, открывшая его, из строки убрана.
  const focus = (dialog: HTMLDivElement | null) => dialog?.focus();
  return (
    <div className="va-pop cn-pop" role="dialog" aria-labelledby={titleId} tabIndex={-1} ref={focus}>
      <h3 className="va-pop-t" id={titleId}>
        {t('Отключить {name}?', { name })}
      </h3>
      {failed ? <ErrorLine text={t('Не отключилось')} /> : null}
      <div className="va-pop-foot">
        <button className="btn is-danger" type="button" disabled={busy} aria-busy={busy || undefined} onClick={onConfirm}>
          {t({ id: 'connection.disconnect', message: 'Отключить' })}
        </button>
        <button className="row-act" type="button" onClick={onCancel}>
          {t('Оставить')}
        </button>
      </div>
    </div>
  );
}

type Opened = 'menu' | 'confirm' | null;

/** Отключение площадки: запись на сервере и, в приложении, вход на этом устройстве. */
function useDisconnect(platform: Platform, onDone: () => void) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function disconnect() {
    setBusy(true);
    setFailed(false);
    try {
      const { result } = await disconnectAndForgetSession(platform, {
        disconnect: disconnectConnection,
        forgetDeviceSession: resetConnectorSession,
        isDesktop: isTauriEnvironment(),
      });
      if (result.connectionRemoved) onDone();
      else setFailed(true);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return { busy, failed, disconnect };
}

interface MenuProps {
  readonly open: boolean;
  readonly updated: string | null;
  readonly hh: HhMenuItems | null;
  readonly onDisconnect: () => void;
}

function HhItems({ hh }: { readonly hh: HhMenuItems }) {
  return (
    <>
      <li role="none">
        <button role="menuitem" type="button" onClick={hh.onRefresh}>
          {t('Обновить сейчас')}
        </button>
      </li>
      {hh.onChange ? (
        <li role="none">
          <button role="menuitem" type="button" onClick={hh.onChange}>
            {t('Сменить резюме')}
          </button>
        </li>
      ) : null}
    </>
  );
}

function ActionsMenu({ open, updated, hh, onDisconnect }: MenuProps) {
  return (
    <ul className="lk-menu-l" role="menu" hidden={!open}>
      {updated ? (
        <li role="none" className="cn-menu-t">
          {updated}
        </li>
      ) : null}
      {hh ? <HhItems hh={hh} /> : null}
      <li role="none">
        <button role="menuitem" type="button" className="is-danger" onClick={onDisconnect}>
          {t({ id: 'connection.disconnect', message: 'Отключить' })}
        </button>
      </li>
    </ul>
  );
}

/** Пункт меню сначала закрывает меню, потом действует. */
function closingFirst(hh: HhMenuItems, close: () => void): HhMenuItems {
  return {
    ...hh,
    onRefresh: () => {
      close();
      hh.onRefresh();
    },
    onChange: hh.onChange
      ? () => {
          close();
          hh.onChange?.();
        }
      : undefined,
  };
}

interface RowButtonProps {
  readonly name: string;
  readonly onConnect?: () => void;
  readonly onDisconnect: () => void;
}

/** Кнопка строки: «Отключить», а при истёкшем входе — «Подключить» (отключение остаётся в меню). */
function RowButton({ name, onConnect, onDisconnect }: RowButtonProps) {
  const label = onConnect ? t('Подключить') : t({ id: 'connection.disconnect', message: 'Отключить' });
  return (
    <button
      className={onConnect ? 'btn is-sm' : 'btn is-sm cn-off'}
      type="button"
      aria-label={`${label} ${name}`}
      onClick={onConnect ?? onDisconnect}
    >
      {label}
    </button>
  );
}

/** Телефон: действия кнопками в строке, без меню «⋯». */
function PhonePlatformActions({ connection, onDisconnected, hh }: ActionsProps) {
  const { busy, failed, disconnect } = useDisconnect(connection.platform, onDisconnected);
  // Вход истёк: обновить и сменить резюме без входа нельзя, макет g39z оставляет «Войти снова».
  const live = hh?.onConnect ? null : hh;
  return (
    <PhoneActions
      name={PLATFORM_NAME[connection.platform]}
      busy={busy}
      failed={failed}
      onDisconnect={() => void disconnect()}
      onRefresh={live?.onRefresh}
      onChange={live?.onChange}
      onConnect={hh?.onConnect}
    />
  );
}

/**
 * Окно приложения на ПК (макет account.html, «Подключения»): «Обновить сейчас», «Сменить резюме»
 * и «Отключить» кнопками в строке; время обновления стоит текстом строки, меню «⋯» нет.
 */
function InlinePlatformActions({ connection, onDisconnected, hh }: PlatformRowProps & { readonly hh: HhMenuItems }) {
  const name = PLATFORM_NAME[connection.platform];
  const [confirm, setConfirm] = useState(false);
  const { busy, failed, disconnect } = useDisconnect(connection.platform, onDisconnected);
  const ref = useDismiss(confirm, () => setConfirm(false));
  // Как в меню раньше: «Обновить сейчас» и «Сменить резюме» остаются и при истёкшем входе.
  const live = hh;
  return (
    <div className="set-r cn-end" ref={ref}>
      {confirm ? null : (
        <>
          {hh.onConnect ? (
            <button className="btn is-sm" type="button" aria-label={t('Подключить {name}', { name })} onClick={hh.onConnect}>
              {t('Подключить')}
            </button>
          ) : null}
          {live ? (
            <button className="btn is-sm" type="button" onClick={live.onRefresh}>
              <Icon name="refresh" />
              {t('Обновить сейчас')}
            </button>
          ) : null}
          {live?.onChange ? (
            <button className="btn is-sm" type="button" onClick={live.onChange}>
              {t('Сменить резюме')}
            </button>
          ) : null}
          <button
            className="btn is-sm is-quiet is-danger cn-off"
            type="button"
            aria-label={t('Отключить {name}', { name })}
            onClick={() => setConfirm(true)}
          >
            {t({ id: 'connection.disconnect', message: 'Отключить' })}
          </button>
        </>
      )}
      {confirm ? (
        <div className="lk-menu cn-menu">
          <DisconnectConfirm
            name={name}
            busy={busy}
            failed={failed}
            onConfirm={() => void disconnect()}
            onCancel={() => setConfirm(false)}
          />
        </div>
      ) : null}
    </div>
  );
}

type ActionsProps = PlatformRowProps & { readonly hh: HhMenuItems | null };

/** Действия подключённой площадки: «Отключить», меню с временем обновления, подтверждение. */
function PlatformActions({ connection, onDisconnected, hh }: PlatformRowProps & { readonly hh: HhMenuItems | null }) {
  const name = PLATFORM_NAME[connection.platform];
  const [opened, setOpened] = useState<Opened>(null);
  const { busy, failed, disconnect } = useDisconnect(connection.platform, onDisconnected);
  const ref = useDismiss(opened !== null, () => setOpened(null));
  const updated = connection.status === 'connected' ? updatedLine(connection.lastImportedAt) : null;
  return (
    <div className="set-r cn-end" ref={ref}>
      {opened === 'confirm' ? null : (
        <RowButton name={name} onConnect={hh?.onConnect} onDisconnect={() => setOpened('confirm')} />
      )}
      <div className="lk-menu cn-menu">
        <button
          className="icon-btn"
          type="button"
          aria-label={t('Ещё действия: {name}', { name })}
          aria-haspopup="menu"
          aria-expanded={opened === 'menu'}
          onClick={() => setOpened(opened === 'menu' ? null : 'menu')}
        >
          <Icon name="more" />
        </button>
        <ActionsMenu
          open={opened === 'menu'}
          updated={updated}
          hh={hh ? closingFirst(hh, () => setOpened(null)) : null}
          onDisconnect={() => setOpened('confirm')}
        />
        {opened === 'confirm' ? (
          <DisconnectConfirm
            name={name}
            busy={busy}
            failed={failed}
            onConfirm={() => void disconnect()}
            onCancel={() => setOpened(null)}
          />
        ) : null}
      </div>
    </div>
  );
}

interface PlatformTextProps {
  readonly connection: CandidateConnection;
  readonly expired?: boolean;
  /** Идёт выбор резюме: вход уже подтверждён, время обновления не нужно. */
  readonly choosing: boolean;
  /** Действия кнопками в строке (телефон и окно приложения): время обновления стоит текстом строки. */
  readonly inline?: boolean;
}

/** Название площадки и её состояние; на телефоне — ещё время обновления. */
function PlatformText({ connection, expired, choosing, inline }: PlatformTextProps) {
  const mobile = useIsMobile();
  const account = connection.status === 'connected' ? connection.account : undefined;
  const updated =
    (mobile || inline) && !choosing && !expired && connection.status === 'connected'
      ? updatedLine(connection.lastImportedAt)
      : null;
  return (
    <>
      <span className="set-t">{PLATFORM_NAME[connection.platform]}</span>
      {expired && mobile ? (
        <span className="set-v">{[account, t('вход истёк')].filter(Boolean).join(' · ')}</span>
      ) : expired ? (
        <span className="set-v is-warn">
          <Icon name="warn" />
          {t('вход истёк')}
        </span>
      ) : (
        <span className="set-v">
          {mobile && choosing
            ? [account, t('вход выполнен')].filter(Boolean).join(' · ')
            : connectionLine(connection)}
        </span>
      )}
      {updated ? <span className="set-v">{updated}</span> : null}
    </>
  );
}

function PlatformRow({ connection, onDisconnected, expired, onRefreshed, onConnected, autoConnect, autoChange }: PlatformRowProps) {
  const [hhEmpty, setHhEmpty] = useState(false);
  const canConnect = connection.platform === 'hh' && connection.status === 'disconnected' && onConnected;
  const hhActions = useHhRowActions(onRefreshed ?? (() => undefined), connection.platform);
  const change = connection.platform === 'hh' ? hhActions.change : undefined;
  const onConnect = expired ? hhActions.connect : undefined;
  const hh = onRefreshed ? { onRefresh: hhActions.refresh, onChange: change, onConnect } : null;
  const isAsked = useRef(autoChange === true && hh !== null && change !== undefined);
  useEffect(() => {
    if (!isAsked.current) return;
    isAsked.current = false;
    change?.();
  }, [change]);
  const mobile = useIsMobile();
  const choosing = hhActions.state.kind === 'choose';
  const inline = !mobile && hh !== null;
  const Actions = mobile ? PhonePlatformActions : PlatformActions;
  return (
    <li className="set-row cn-row">
      <div className="set-l">
        <PlatformText connection={connection} expired={expired} choosing={choosing} inline={inline} />
        {connection.status === 'connected' && !choosing ? (
          <ConnectionImportToggle
            platform={connection.platform}
            enabled={connection.importProfile}
          />
        ) : null}
        {hh ? <HhRowResult actions={hhActions} /> : null}
        {hhEmpty ? <StatusLine state="err" text={t('На hh.ru у вас нет резюме')} /> : null}
      </div>
      {connection.status === 'connected' && !(mobile && choosing) ? (
        inline && hh ? (
          <InlinePlatformActions connection={connection} onDisconnected={onDisconnected} hh={hh} />
        ) : (
          <Actions connection={connection} onDisconnected={onDisconnected} hh={hh} />
        )
      ) : null}
      {canConnect ? (
        <HhConnectAction onConnected={onConnected} onEmpty={setHhEmpty} autoOpen={autoConnect} />
      ) : null}
    </li>
  );
}

function MailRow({ email, verified }: { readonly email: string | null; readonly verified: boolean }) {
  const state = verified ? t('подтверждена') : t('не подтверждена');
  return (
    <li className="set-row cn-row">
      <div className="set-l">
        <span className="set-t">{t('Почта')}</span>
        <span className="set-v">{[email, state].filter(Boolean).join(' · ')}</span>
      </div>
    </li>
  );
}

function TelegramRow({ telegram }: { readonly telegram: NonNullable<Connections['telegram']> }) {
  return (
    <li className="set-row cn-row">
      <div className="set-l">
        <span className="set-t">Telegram</span>
        {telegram.connected ? <span className="set-v">{t('подключён')}</span> : null}
      </div>
      {telegram.connected ? null : (
        <div className="set-r cn-end">
          <Link className="btn is-sm" to={buildNodePath('n02')} aria-label={t('Подключить Telegram')}>
            {t('Подключить')}
          </Link>
        </div>
      )}
    </li>
  );
}

/** Обновить профиль с площадки можно только в приложении: он читается в сессии площадки. */
function refreshInApp(connection: CandidateConnection): boolean {
  return connection.status === 'connected' && isTauriEnvironment();
}

interface CardProps {
  readonly title: string;
  readonly data: Connections;
  readonly platforms: readonly CandidateConnection[];
  readonly onDisconnected: (platform: Platform) => void;
  readonly onReload: () => void;
  readonly autoConnect: boolean;
  readonly autoChange: boolean;
}

/** Все подключения карточкой с действиями (на телефоне — после нажатия на строку списка). */
function ConnectionsCard(props: CardProps) {
  const { title, data, platforms, onDisconnected, onReload, autoConnect, autoChange } = props;
  const { session } = useShell();
  const titleId = useId();
  return (
    <section className="set-group" aria-labelledby={titleId}>
      <h2 className="set-h" id={titleId}>
        {title}
      </h2>
      <ul className="set-list">
        <MailRow email={session.email} verified={emailConfirmed(session)} />
        {platforms.map((connection) => (
          <PlatformRow
            key={connection.platform}
            connection={connection}
            expired={
              connection.platform === 'hh' && connection.status === 'connected' && data.hhExpired
            }
            onDisconnected={() => onDisconnected(connection.platform)}
            onRefreshed={refreshInApp(connection) ? onReload : undefined}
            onConnected={onReload}
            autoConnect={autoConnect}
            autoChange={autoChange}
          />
        ))}
        {data.telegram ? <TelegramRow telegram={data.telegram} /> : null}
      </ul>
    </section>
  );
}

function countTitle(
  session: Parameters<typeof emailConfirmed>[0],
  connections: readonly CandidateConnection[],
  telegram: Connections['telegram'],
): string {
  const count = connectedCount({
    emailVerified: emailConfirmed(session),
    connections,
    telegram: telegram ? telegram.connected : null,
  });
  return t('Подключено {connected} из {total}', { connected: count.connected, total: count.total });
}

type PhoneView = 'list' | 'card' | 'connect';

/** За действием со строкой hh.ru сюда приходят по ссылке: тогда карточка открыта сразу. */
function firstView(search: string): PhoneView {
  return hhImportMode(window.location.search) === null && !asksHhResumes(search) ? 'list' : 'card';
}

/** n03 «Подключения»: почта, площадки и Telegram; отключение — на месте строки (N3f). */
export function ConnectionsScreen({ node }: { readonly node: B640Node }) {
  const { session, search } = useShell();
  const toast = useToast();
  const load = useLoad(connectionsRead.read);
  // Телефон: сначала список (g34), по нажатию — карточка с действиями (g34c, g34f).
  const mobile = useIsMobile();
  const [opened, setOpened] = useState<PhoneView>(() => firstView(search));
  if (load.state !== 'ready') {
    return (
      <SettingsPage node={node} heading={t('Подключения')} busy={load.state === 'loading'}>
        {load.state === 'error' ? <SectionError text={t('Подключения не загрузились')} onRetry={load.retry} /> : null}
      </SettingsPage>
    );
  }
  const { platforms, telegram, hhExpired } = load.data;
  const rows = offeredRows(platforms);
  const disconnected = (platform: Platform) => {
    toast.show({ text: t('{name}: отключено', { name: PLATFORM_NAME[platform] }) });
    // Лист входа открывается сам только по нажатию в списке, не после отключения.
    setOpened((current) => (current === 'connect' ? 'card' : current));
    load.retry();
  };
  const title = countTitle(session, platforms, telegram);
  if (mobile && opened === 'list') {
    return (
      <SettingsPage node={node} heading={t('Подключения')}>
        <ConnectionsIndex
          title={title}
          emailVerified={emailConfirmed(session)}
          platforms={rows}
          hhExpired={hhExpired}
          telegram={telegram ? telegram.connected : null}
          onOpen={(connectHh) => setOpened(connectHh ? 'connect' : 'card')}
        />
      </SettingsPage>
    );
  }
  return (
    <SettingsPage node={node} heading={t('Подключения')}>
      <ConnectionsCard
        title={title}
        data={load.data}
        platforms={rows}
        onDisconnected={disconnected}
        onReload={load.retry}
        autoConnect={opened === 'connect'}
        autoChange={asksHhResumes(search)}
      />
    </SettingsPage>
  );
}
