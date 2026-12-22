import type { CheckedContent, PackageLine } from '../../server/domain/profilePackage';
import { speaksInFirstPerson } from '../../server/domain/experienceFactRewrite';
import { textLanguage } from '../../server/domain/profileLanguage';
import type { StoryCase } from './stories';

const PROSE = new Set(['about', 'result', 'project']);

/** Что в пакете не так; пустой список — рассказ разобран верно. */
export function scoreStory(story: StoryCase, content: CheckedContent): string[] {
  const { lines, droppedFactIds } = content;
  const { expect: want } = story;
  const of = (kind: PackageLine['kind']) => lines.filter((line) => line.kind === kind);
  const texts = lines.map((line) => line.text);
  const written = lines.filter((line) => line.kind !== 'wish').map((line) => line.text);
  const prose = lines.filter((line) => PROSE.has(line.kind));
  const gone = new Set([
    ...droppedFactIds,
    ...lines.flatMap((line) => [...line.sourceFactIds, ...(line.replacesMemoryIds ?? [])]),
  ]);
  const teamSize = Number(of('teamSize')[0]?.text ?? 0);
  const checks: readonly (readonly [boolean, string])[] = [
    ...(want.mentions ?? []).map(
      (pattern) => [texts.some((text) => pattern.test(text)), `нет ${pattern.source}`] as const,
    ),
    ...(want.never ?? []).map(
      (pattern) =>
        [!written.some((text) => pattern.test(text)), `лишнее ${pattern.source}`] as const,
    ),
    ...(want.gone ?? []).map((id) => [gone.has(id), `осталась сырая запись ${id}`] as const),
    ...(want.projectIds ?? []).map(
      (id) =>
        [of('project').some((line) => line.projectId === id), `не обновлён проект ${id}`] as const,
    ),
    [
      want.newProjects === undefined ||
        of('project').filter((line) => !line.projectId).length === want.newProjects,
      'число новых проектов',
    ],
    [want.newPlaces === undefined || of('place').length === want.newPlaces, 'число новых мест'],
    [of('skill').length >= (want.minSkills ?? 0), `навыков ${of('skill').length}`],
    [lines.length >= (want.minLines ?? 0), `строк ${lines.length}`],
    [lines.length <= (want.maxLines ?? Infinity), `строк ${lines.length}`],
    [want.teamSize === undefined || teamSize === want.teamSize, `команда ${teamSize}`],
    [!prose.some((line) => speaksInFirstPerson(line.text)), 'первое лицо'],
    [
      !want.language ||
        prose.every((line) => (textLanguage(line.text) ?? want.language) === want.language),
      'чужой язык',
    ],
  ];
  return checks.flatMap(([passed, problem]) => (passed ? [] : [problem]));
}
