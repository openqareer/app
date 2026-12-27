import { readCardBoard, type CardBoardInput, type CardBoardReading } from './cardBoard';
import { readJsonLdPostings } from './freehire/jsonLdPosting';

/**
 * B911: GoHire открывал все карточки доски каждым чтением и упирался в 429, а одна карточка без
 * разметки оставляла чтение неполным навсегда. Название стоит в адресе вакансии: тот же адрес —
 * та же вакансия.
 */
const NEW_CARDS_PER_READING = 60;
/** При темпе площадки (запрос в секунду) это не больше 60 запросов за чтение. */
const CARDS_BUDGET_MS = 60_000;

export function readGohireCards(input: CardBoardInput): Promise<CardBoardReading> {
  return readCardBoard(input, {
    unchanged: (known, link) => known.url === link.url,
    record: (html, { link }) => {
      const posting = readJsonLdPostings(html)[0];
      if (!posting?.title) return undefined;
      return {
        externalId: link.id,
        url: link.url,
        title: posting.title,
        company: posting.company,
        description: posting.description,
        location: posting.location,
        remote: posting.remote,
        datePosted: posting.datePosted,
      };
    },
    newPerReading: NEW_CARDS_PER_READING,
    budgetMs: CARDS_BUDGET_MS,
    stopOn: (error) => error instanceof Error && /\b429\b/.test(error.message),
  });
}
