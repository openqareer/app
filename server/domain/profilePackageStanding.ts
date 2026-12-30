import type { PackageLine } from './profilePackage';
import { nameTokens, sameName } from './profilePackageNames';
import type { PackageRequest } from './profilePackageRequest';
import { lostNumbers } from './profilePackageText';
import { quantityFacts } from './quantityFacts';
import { lostSpans } from './shortSpans';

/** Тексты профиля, которые пакет не меняет. */
export function standingTexts(request: PackageRequest, lines: readonly PackageLine[]): string[] {
  const gone = new Set(lines.flatMap((line) => line.replacesMemoryIds ?? []));
  const changed = new Set(lines.map((line) => line.projectId));
  const abouts = lines.filter((line) => line.kind === 'about');
  const { about, places, projects } = request;
  return [
    ...about
      .map(({ text }) => text)
      .filter(
        (text) =>
          !abouts.some(({ aboutMode, previous }) => aboutMode === 'all' || previous === text),
      ),
    ...places.flatMap((place) =>
      place.lines.filter((line) => !gone.has(line.memoryId)).map(({ text }) => text),
    ),
    ...projects
      .filter(({ projectId }) => !changed.has(projectId))
      .map((project) => project.description),
  ];
}

/** Число прежней строки не должно пропасть, когда её заменяет новая. */
export function erasedNumbers(
  request: PackageRequest,
  lines: readonly PackageLine[],
  aboutAsked: boolean,
  outdated: ReturnType<typeof quantityFacts>,
): string[] {
  const keptText = [...standingTexts(request, lines), ...lines.map(({ text }) => text)].join('\n');
  const kept = [...quantityFacts(keptText), ...outdated];
  return lines.flatMap((line) => {
    if (line.kind === 'remove' || line.kind === 'teamSize') return [];
    if (line.aboutMode === 'all' && aboutAsked) return [];
    const lost = [
      ...lostNumbers(line.previous ?? '', kept),
      ...lostSpans(line.previous ?? '', keptText),
    ];
    return lost.length > 0
      ? [`«${line.text.slice(0, 80)}»: верни из прежнего текста ${lost.join(', ')}`]
      : [];
  });
}

/** «n8n» из переписанного абзаца «О себе» не должно пропасть вместе с ним. */
export function erasedNames(request: PackageRequest, lines: readonly PackageLine[]): string[] {
  const kept = [...standingTexts(request, lines), ...lines.map(({ text }) => text)].flatMap(
    nameTokens,
  );
  return lines.flatMap((line) => {
    if (line.kind !== 'about' || line.aboutMode !== 'paragraph') return [];
    const lost = nameTokens(line.previous ?? '').filter(
      (name) => !kept.some((other) => sameName(other, name)),
    );
    return lost.length > 0 ? [`about: верни из прежнего абзаца ${lost.join(', ')}`] : [];
  });
}
