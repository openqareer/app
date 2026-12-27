import type { HhResumeVisibility } from '../../../shared/hhCandidateSession';
import { plainText } from './hhMarkup';
import { hhQaBlocks } from './hhResumeCards';

const HIDDEN = /не\s+видно\s+никому|скрыто\s+от\s+всех/iu;
const SHOWN = /видно\s+(?:всем|работодател|компаниям)/iu;

export function resumeCardId(card: string): string | undefined {
  return (
    /href=["']\/resume\/([A-Za-z0-9]+)\/?(?:\?[^"']*)?["']/u.exec(card)?.[1] ??
    /data-qa=["']resume-card-link-([A-Za-z0-9]+)["']/u.exec(card)?.[1]
  );
}

/**
 * B982: у видимого резюме (разметка 1.1.297) описание карточки без `changeVisibility` — доход и формат
 * работы; `changeVisibility` появляется, когда видимость ограничена. Незнакомые слова — не прочитано.
 */
function cardVisibility(card: string): HhResumeVisibility | undefined {
  const text = plainText(card);
  if (HIDDEN.test(text)) return 'hidden';
  if (SHOWN.test(text)) return 'visible';
  const isDescribed = hhQaBlocks(card, 'title-description').length > 0;
  const isLimited = card.includes('title-description_changeVisibility');
  return isDescribed && !isLimited ? 'visible' : undefined;
}

/** Видимость резюме в списке кандидата hh.ru по номеру; чего карточка не говорит, того здесь нет. */
export function hhResumeVisibilities(html: string): ReadonlyMap<string, HhResumeVisibility> {
  return new Map(
    hhQaBlocks(html, 'resume').flatMap((card) => {
      const id = resumeCardId(card);
      const visibility = cardVisibility(card);
      return id && visibility ? [[id, visibility] as const] : [];
    }),
  );
}
