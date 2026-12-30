import type { CheckedContent, PackageLine } from '../../server/domain/profilePackage';
import { speaksInFirstPerson } from '../../server/domain/experienceFactRewrite';
import { textLanguage } from '../../server/domain/profileLanguage';
import { sentenceCount } from '../../server/domain/profilePackageSources';
import type { StoryCase } from './stories';

const PROSE = new Set(['about', 'result', 'project']);

type Check = readonly [passed: boolean, problem: string];

/** Перенос строк в новое место и вопрос о спорном сроке. */
function placeChecks({ expect: want }: StoryCase, { lines, clarify }: CheckedContent): Check[] {
  const moved = new Set(
    lines.flatMap((line) => (line.dependsOn ? (line.replacesMemoryIds ?? []) : [])),
  );
  return [
    ...(want.moved ?? []).map((id): Check => [moved.has(id), `строка ${id} не перенесена`]),
    [
      want.clarify === undefined || Boolean(clarify) === want.clarify,
      `вопрос: ${clarify ?? 'нет'}`,
    ],
  ];
}

/** Невыполненная просьба названа, а выполненная невыполненной не названа. */
function undoneChecks({ expect: want }: StoryCase, { undone = [] }: CheckedContent): Check[] {
  if (!want.undone) return [];
  const told = undone.map(({ text }) => text);
  return [
    ...want.undone.map((pattern): Check => [
      told.some((text) => pattern.test(text)),
      `промолчал о ${pattern.source}`,
    ]),
    [told.length <= want.undone.length, `лишнее «не внесено»: ${told.join(' | ')}`],
  ];
}

/** Просьба о разделе выполнена, а знания и чужие факты не стали сделанным. */
function requestChecks({ expect: want }: StoryCase, prose: readonly PackageLine[]): Check[] {
  return [
    ...(want.neverDone ?? []).map(
      (pattern) =>
        [!prose.some(({ text }) => pattern.test(text)), `приписано ${pattern.source}`] as Check,
    ),
    [
      want.aboutSentences === undefined ||
        prose.some(
          ({ aboutMode, text }) =>
            aboutMode === 'all' && sentenceCount(text) <= want.aboutSentences!,
        ),
      'новый раздел «О себе» не по просьбе',
    ],
  ];
}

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
    ...requestChecks(story, prose),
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
    ...placeChecks(story, content),
    ...undoneChecks(story, content),
    [!want.noWishes || of('wish').length === 0, 'пожелания из чужой вакансии'],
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
