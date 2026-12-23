/** Карточки инструментов главной языка: только те, чьи страницы на этом языке уже открыты. */
import {
  localizedPath,
  siteLanguage,
  SITE_LANGUAGES,
  type SiteLanguage,
  type SiteLanguageCode,
} from '../../../../shared/siteLanguages';
import type { ToolIcon } from '../landingHomeContent';
import type { Card, SiteContent } from './types';

export interface HomeToolCard extends Card {
  readonly href: string;
  readonly icon: ToolIcon;
}

interface HomeToolPage {
  readonly key: Exclude<keyof SiteContent['home']['tools'], 'kicker' | 'heading'>;
  readonly path: string;
  readonly icon: ToolIcon;
}

/** Порядок и значки те же, что на русской главной. */
const HOME_TOOL_PAGES: readonly HomeToolPage[] = [
  { key: 'calculator', path: '/tools/salary-calculator', icon: 'calc' },
  { key: 'resume', path: '/tools/resume', icon: 'doc' },
  { key: 'interviews', path: '/tools/interview-questions', icon: 'chat' },
  { key: 'relocation', path: '/tools/relocation', icon: 'globe' },
];

export function homeTools(
  code: SiteLanguageCode,
  content: SiteContent,
  languages: readonly SiteLanguage[] = SITE_LANGUAGES,
): readonly HomeToolCard[] {
  const open = siteLanguage(code, languages).translatedPaths;
  return HOME_TOOL_PAGES.filter(({ path }) => open.includes(path)).map(({ key, path, icon }) => ({
    ...content.home.tools[key],
    href: localizedPath(path, code),
    icon,
  }));
}
