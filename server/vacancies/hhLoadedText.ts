import { extractSkillsFromText } from '../connectors/telegramChannelParser';
import type { UnifiedVacancy } from '../domain/unifiedVacancy';
import { isHhUnfinishedText } from './hhStubText';

/** Что сказано в тексте без разметки: перенос строки и знак пункта — не содержание. */
const contentOf = (text: string): string => text.replace(/[\s-]+/g, '');

/** B872: новый текст пишется, только если он не короче прежнего и говорит не то же самое. */
function replacesText(next: string, previous: string): boolean {
  const before = contentOf(previous);
  const after = contentOf(next);
  return after !== before && after.length >= before.length;
}

/** Запись пула после чтения карточки hh: текст, навыки и отметка «страница прочитана». */
export function withLoadedText(
  vacancy: UnifiedVacancy,
  loadedText: string | undefined,
  loadedSkills: readonly string[],
): UnifiedVacancy {
  const previous = vacancy.fullDescription?.trim() ? vacancy.fullDescription : undefined;
  const written = loadedText && replacesText(loadedText, previous ?? '') ? loadedText : undefined;
  const kept = written ?? previous;
  const existingSkills = vacancy.requiredSkills ?? [];
  // Работодатели на hh часто не заполняют «Ключевые навыки»: тогда требования
  // берутся из текста описания тем же словарём, что у ленты Telegram (B304).
  const pageSkills =
    loadedSkills.length > 0 ? [...loadedSkills] : extractSkillsFromText(written ?? '');
  // B872: навыки, взятые из обрывка, дополняются тем, что есть в полном тексте.
  const skills =
    previous && written
      ? [...new Set([...existingSkills, ...pageSkills])]
      : existingSkills.length > 0
        ? existingSkills
        : pageSkills;
  return {
    ...vacancy,
    ...(written ? { fullDescription: written } : {}),
    requiredSkills: skills,
    // B794, B872: короткий или кончающийся заголовком текст после чтения повторно не читается.
    ...(kept && isHhUnfinishedText(kept) ? { descriptionShort: true } : {}),
  };
}
