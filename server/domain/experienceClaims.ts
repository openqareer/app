/** B947: сколько лет опыта кандидат назвал сам — в заголовке и «О себе». */
const PERIOD =
  /(?:за|в течение|последни\p{L}*|первы\p{L}*|in|over the (?:last|past)|the (?:last|past|first))\s+$/iu;
const CLAIM =
  /(более|свыше|больше|over|more than)?\s*(?<![\p{L}\d.,])(\d{1,2})\s*(\+)?[-\s]*(?:лет|года|год|years?)(?![\p{L}])/giu;

/** Названное число расходится с посчитанным по датам; «15+» и «более 15» при 16 — не расхождение. */
export function contradictsYears(statements: readonly string[], counted: number): boolean {
  return statements.some((statement) =>
    [...statement.matchAll(CLAIM)].some((match) => {
      if (!match[1] && PERIOD.test(statement.slice(0, match.index + match[0].indexOf(match[2]!)))) {
        return false;
      }
      const claimed = Number(match[2]);
      return match[1] || match[3] ? counted < claimed : counted !== claimed;
    }),
  );
}
