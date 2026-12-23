import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { authLanguageForHtmlLang, localizeAuthTarget } from '../../../shared/authLanguagePath';
import type { LandingFeedRow } from '../../../shared/landingStats';
import { prepareAuthLanguage } from './authLanguage';
import MatchDialog from './MatchDialog';

/**
 * B889: the sign-in window over the server-rendered «Вакансии» pages. The pages load this
 * module only when «Узнать совпадение» is pressed, so a visitor who never presses it downloads
 * none of it. The window is the same one the landing opens.
 */
let root: Root | null = null;
let host: HTMLElement | null = null;

function close(): void {
  root?.unmount();
  host?.remove();
  root = null;
  host = null;
}

export default async function openCatalogMatch(
  job: LandingFeedRow,
  opener: HTMLElement | null,
): Promise<void> {
  // B918: на странице другого языка окно говорит на нём же; словарь грузится до отрисовки.
  const language = authLanguageForHtmlLang(document.documentElement.lang);
  if (language) {
    try {
      await prepareAuthLanguage(language);
    } catch {
      // Словарь не загрузился: вместо русского окна ведём по самой ссылке.
      const href = opener?.getAttribute('href');
      if (href) return window.location.assign(href);
    }
  }
  close();
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  root.render(
    <MatchDialog
      job={job}
      opener={opener}
      onClose={close}
      // B874: письмо с кодом и сброс пароля остаются на языке страницы.
      onNavigate={(path) => window.location.assign(localizeAuthTarget(path, language ?? 'ru'))}
    />,
  );
}
