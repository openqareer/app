import { readCardBoard, type CardBoardInput, type CardBoardReading } from './cardBoard';
import { readJsonLdPostings } from './freehire/jsonLdPosting';
import { GohireResting } from './gohirePace';

/**
 * B911: GoHire открывал все карточки доски каждым чтением и упирался в 429, а одна карточка без
 * разметки оставляла чтение неполным навсегда. Название стоит в адресе вакансии: тот же адрес —
 * та же вакансия.
 */
const NEW_CARDS_PER_READING = 20;
/** При темпе хоста (запрос в 3 с) это не больше 20 запросов за чтение. */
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
    stopOn: (error) =>
      error instanceof GohireResting ||
      (error instanceof Error && /\b(403|429)\b/.test(error.message)),
  });
}
