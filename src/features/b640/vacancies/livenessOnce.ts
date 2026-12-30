import { postVacancyLiveness } from './b640Api';

type Liveness = Awaited<ReturnType<typeof postVacancyLiveness>>;

/** Ответ проверки, полученный только что, годится и для «Откликнуться». */
const FRESH_MS = 5 * 60_000;
const checks = new Map<string, { readonly at: number; readonly answer: Promise<Liveness> }>();

/** B909: карточка и отклик ждут одну и ту же проверку, а не запускают две. */
export function checkVacancyOnce(vacancyId: string): Promise<Liveness> {
  const known = checks.get(vacancyId);
  if (known && Date.now() - known.at < FRESH_MS) return known.answer;
  const answer = postVacancyLiveness(vacancyId);
  checks.set(vacancyId, { at: Date.now(), answer });
  answer.catch(() => checks.delete(vacancyId));
  return answer;
}

export function forgetVacancyChecksForTests(): void {
  checks.clear();
}
