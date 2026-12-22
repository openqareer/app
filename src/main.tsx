import './services/schemaRuntime';
import React from 'react';
import ReactDOM from 'react-dom/client';
import App, { preloadPublicPage } from './App.tsx';
import './App.css';
import '@fontsource/onest/cyrillic-400.css';
import '@fontsource/onest/cyrillic-500.css';
import '@fontsource/onest/cyrillic-600.css';
import '@fontsource/onest/cyrillic-700.css';
import '@fontsource/onest/latin-400.css';
import '@fontsource/onest/latin-500.css';
import '@fontsource/onest/latin-600.css';
import '@fontsource/onest/latin-700.css';
import './features/site/publicSite.css';
import './features/site/landingHome.css';
import './features/site/countryFitPage.css';
import './features/shell/session-gate.css';
import './features/desktopNotify/desktopNotificationService';
import { splitAuthPath } from '../shared/authLanguagePath';
import { loadAuthPages } from './features/site/authPagesLoader';
import { prepareAuthLanguage } from './features/site/authLanguage';
import { APP_SIGN_IN_PATH } from './features/site/appSignIn';
import { getStoredSessionToken } from './features/coach/apiClient';
import {
  prepareAppSignInLanguage,
  prepareDesktopSignInLanguage,
} from './features/i18n/interfaceLanguage';
import { readSavedDesktopSessionToken } from './services/desktop/desktopSessionToken';
import { captureEmbeddedLandingStats } from './features/site/embeddedLandingStats';
import { isTauriEnvironment } from './services/desktop/desktopBridge';
import { installExternalLinkInterceptor } from './services/desktop/externalLinkInterceptor';
import { openExternalLink } from './services/desktop/openExternalLink';
import { installTitleTooltips } from './services/desktop/titleTooltips';

document.documentElement.dataset.release = import.meta.env.VITE_OPENQAREER_RELEASE || 'local';

if (isTauriEnvironment()) {
  installExternalLinkInterceptor(document, openExternalLink);
  installTitleTooltips(document);
}

captureEmbeddedLandingStats();

const root = document.getElementById('root');
if (!root) throw new Error('OpenQareer root mount point is missing');

function mountApp() {
  ReactDOM.createRoot(root!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}

const authPath = splitAuthPath(window.location.pathname);

if (!isTauriEnvironment() && authPath.language !== 'ru') {
  // B874: словарь языка страницы готов до первой отрисовки, иначе форма мигнёт русским.
  void prepareAuthLanguage(authPath.language)
    .then(loadAuthPages)
    .catch(() => undefined)
    .then(mountApp);
} else if (!isTauriEnvironment() && ['/login', '/signup'].includes(window.location.pathname)) {
  // Keep the styled, disabled server form until its lazy module AND CSS are
  // ready. Otherwise createRoot commits an empty Suspense fallback in between.
  void loadAuthPages().then(mountApp);
} else if (!isTauriEnvironment() && window.location.pathname === APP_SIGN_IN_PATH) {
  // B874: открывается из приложения, поэтому язык — у браузера, а не у адреса.
  void prepareAppSignInLanguage(navigator.languages)
    .catch(() => undefined)
    .then(mountApp);
} else if (!isTauriEnvironment()) {
  // B577: a public page is loaded before the mount, so createRoot replaces the
  // prerendered page with the same page in one commit, never with an empty root.
  void preloadPublicPage(window.location.pathname)
    .catch(() => undefined)
    .then(mountApp);
} else {
  // B874: до входа окно говорит на языке системы.
  void hasDesktopSession()
    .then(prepareDesktopSignInLanguage)
    .catch(() => undefined)
    .then(mountApp);
}

/** Вход может лежать только в файле приложения: WebKit теряет `localStorage` (B327). */
async function hasDesktopSession(): Promise<boolean> {
  return Boolean(
    getStoredSessionToken() ?? (await readSavedDesktopSessionToken().catch(() => null)),
  );
}

if (isTauriEnvironment()) {
  // B359: one updater for the window; «Сегодня» shows its strip.
  // B722: «Обновлять автоматически» из n06 — настройка этого компьютера, по умолчанию включена.
  void Promise.all([
    import('./features/appUpdate/useDesktopUpdater'),
    import('./features/b640/account/deviceSettingsApi'),
  ]).then(async ([{ desktopUpdater }, { getDeviceSettings }]) => {
    const settings = await getDeviceSettings().catch(() => null);
    desktopUpdater.setAutoInstall(settings?.autoUpdate ?? true);
    desktopUpdater.start();
  });
}
