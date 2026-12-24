import {
  PROFILE_PACKAGE_MAX_LINES,
  PROFILE_PACKAGE_TEXT_MAX,
  type ProfilePackageNoRoom,
} from '../../shared/profilePackage';
import type { PackageLine } from './profilePackage';
import { plainLine } from './profilePackageCard';
import { measuresOf, named } from './profilePackageMeasures';
import { citesAdded, newSentences, sameName, says } from './profilePackageReplaced';
import type { PackageRequest } from './profilePackageRequest';
import { sentencesOf } from './profilePackageSources';
import { RETOLD_SHARE, stems } from './textStems';

export const NO_ROOM_TEXTS_MAX = 40;
export const NO_ROOM_TEXT_CHARS = 200;

const clip = (text: string): string =>
  text.length > NO_ROOM_TEXT_CHARS ? `${text.slice(0, NO_ROOM_TEXT_CHARS - 1).trimEnd()}…` : text;

/** С тем же числом хватает и половины общих слов: «снизил брак» и «сократил долю брака» — одно дело. */
const SAME_MEASURE_SHARE = 0.5;

function retells(said: string, other: string): boolean {
  const [facts, known] = [measuresOf(said), measuresOf(other)];
  const share = facts.length > 0 ? SAME_MEASURE_SHARE : RETOLD_SHARE;
  const words = stems(said).filter((stem) => !/\d/u.test(stem));
  const common = words.filter((stem) => says(stems(other), stem));
  return common.length >= words.length * share && facts.every((one) => named(one, known));
}

/** Новые предложения без пересказов: модель отвечает не один раз и то же дело называет по-разному. */
function missing(text: string, seen: readonly string[]): string[] {
  const standing = seen.flatMap(sentencesOf);
  return newSentences(text, seen).filter((said) => !standing.some((one) => retells(said, one)));
}

/** Навык стоит под своим названием, остальное может стоять и другими словами. */
const stands = (lines: readonly PackageLine[], seen: readonly string[], line: PackageLine) =>
  line.kind === 'skill'
    ? lines.some(({ kind, text }) => kind === 'skill' && sameName(text, line.text))
    : missing(line.text, seen).length === 0;

/**
 * Что из нового не поместилось: в раздел с пределом длины или в пакет с пределом строк. `told` —
 * строки ответов модели до сверки с карточкой, `lines` — то, что увидит кандидат, `cut` — ответ
 * обрезан по пределу ещё до сверки.
 */
export function withoutRoom(
  request: PackageRequest,
  told: readonly PackageLine[],
  lines: readonly PackageLine[],
  cut = false,
): ProfilePackageNoRoom[] {
  const news = told.filter((line) => !request.card || citesAdded(request, line));
  const seen = lines.map((line) => plainLine(line).text);
  const sections = (['about', 'project'] as const).flatMap((kind) =>
    lines
      .filter((line) => line.kind === kind)
      .flatMap((slot): ProfilePackageNoRoom[] => {
        const { text } = plainLine(slot);
        const texts = news
          .filter((line) => line.kind === kind && (kind === 'about' || line.group === slot.group))
          .flatMap((line) => missing(line.text, seen));
        const full = `${text} ${texts.join(' ')}`.length > PROFILE_PACKAGE_TEXT_MAX;
        return texts.length > 0 && full ? [noRoom(kind, slot.group, texts)] : [];
      }),
  );
  if (lines.length < PROFILE_PACKAGE_MAX_LINES && !cut) return sections;
  const left = news.filter(
    (line) => line.kind !== 'remove' && line.kind !== 'about' && !stands(lines, seen, line),
  );
  // Проект, который стоит в пакете, уже разобран выше.
  const names = new Set(lines.filter(({ kind }) => kind === 'project').map(({ group }) => group));
  const texts = left
    .filter(({ kind, group }) => kind !== 'project' || !names.has(group))
    .map(({ text }) => text);
  return texts.length > 0 ? [...sections, noRoom('package', '', texts)] : sections;
}

const noRoom = (
  where: ProfilePackageNoRoom['where'],
  group: string,
  texts: readonly string[],
): ProfilePackageNoRoom => ({
  ...{ where, group },
  texts: [...new Set(texts.map(clip))].slice(0, NO_ROOM_TEXTS_MAX),
});
