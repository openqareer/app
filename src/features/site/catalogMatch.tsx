import React from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { LandingFeedRow } from '../../../shared/landingStats';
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

export default function openCatalogMatch(job: LandingFeedRow, opener: HTMLElement | null): void {
  close();
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  root.render(
    <MatchDialog
      job={job}
      opener={opener}
      onClose={close}
      onNavigate={(path) => window.location.assign(path)}
    />,
  );
}
