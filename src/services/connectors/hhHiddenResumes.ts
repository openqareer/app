import { plainText } from './hhMarkup';
import { hhQaBlocks } from './hhResumeCards';

const HIDDEN = /не\s+видно\s+никому|скрыто\s+от\s+всех/iu;

export function resumeCardId(card: string): string | undefined {
  return (
    /href=["']\/resume\/([A-Za-z0-9]+)\/?(?:\?[^"']*)?["']/u.exec(card)?.[1] ??
    /data-qa=["']resume-card-link-([A-Za-z0-9]+)["']/u.exec(card)?.[1]
  );
}

/** B982: резюме, которые список hh.ru прямо называет скрытыми. Нет этих слов — видимость не известна. */
export function hiddenHhResumesListed(html: string): ReadonlySet<string> {
  return new Set(
    hhQaBlocks(html, 'resume').flatMap((card) => {
      const id = resumeCardId(card);
      return id && HIDDEN.test(plainText(card)) ? [id] : [];
    }),
  );
}
