import { isBuildMarked } from './buildFreshness';

export function appVersionLine(version: string, commitSha: string): string {
  const trimmedSha = commitSha.trim();
  if (!isBuildMarked(trimmedSha)) return `OpenQareer ${version}`;
  const shortSha = trimmedSha.length >= 7 ? trimmedSha.slice(0, 7) : '';
  return `OpenQareer ${version} · сборка ${shortSha}`;
}
