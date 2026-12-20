import { interfaceLocale, t } from '../../../../shared/i18n/t';
import { isBuildMarked } from '../../shell/buildFreshness';

function buildDay(time: number): string {
  return new Intl.DateTimeFormat(interfaceLocale(), {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Moscow',
  })
    .format(time)
    .replace(/\s*г\.$/u, '');
}

/** «Версия 1.1.0 · сборка a1b2c3d · 19 ноября 2026»: по строке видно, какая сборка стоит. */
export function appBuildLine(version: string, commitSha: string, builtAt: string): string {
  const sha = commitSha.trim();
  const parts = [t('Версия {version}', { version })];
  if (isBuildMarked(sha)) parts.push(t('сборка {sha}', { sha: sha.slice(0, 7) }));
  const time = Date.parse(builtAt);
  if (Number.isFinite(time)) parts.push(buildDay(time));
  return parts.join(' · ');
}
