import { postVacancyLiveness } from './b640Api';

type Liveness = Awaited<ReturnType<typeof postVacancyLiveness>>;

/** Сколько помнить ответ «снята». */
const CLOSED_MS = 5 * 60_000;
const checks = new Map<string, { readonly at: number; readonly answer: Promise<Liveness> }>();

/**
 * B909: карточка и отклик ждут одну идущую проверку. Запоминается только «снята»: «не закрыта»
 * сервер отдаёт и когда не успел, поэтому следующий спрашивает снова.
 */
export function checkVacancyOnce(vacancyId: string): Promise<Liveness> {
  const known = checks.get(vacancyId);
  if (known && Date.now() - known.at < CLOSED_MS) return known.answer;
  const answer = postVacancyLiveness(vacancyId);
  checks.set(vacancyId, { at: Date.now(), answer });
  const forget = () => checks.delete(vacancyId);
  answer.then(({ closed }) => closed || forget(), forget);
  return answer;
}

export function forgetVacancyChecksForTests(): void {
  checks.clear();
}
