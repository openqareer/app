/**
 * B911: адрес вакансии, который открывает человек. ADP MyJobs по сохранённому у нас
 * `/cx/job/<номер>` показывает пустую страницу; рабочий вид — `/cx/job-details?reqId=<номер>`.
 * Сохранённый адрес не меняется: по нему идут склейка, отметки «отклик отправлен» и
 * проверка снятия. Функция зовётся только там, где адрес отдаётся человеку.
 */
const ADP_MYJOBS_OLD =
  /^https:\/\/myjobs\.adp\.com\/([a-z0-9._-]+)\/cx\/job\/([a-z0-9_-]+)\/?(?:\?([^#]*))?(#.*)?$/iu;

export function humanVacancyUrl(url: string): string {
  const match = ADP_MYJOBS_OLD.exec(url);
  if (!match) return url;
  const [, board, id, query, hash] = match;
  const rest = query ? `&${query}` : '';
  return `https://myjobs.adp.com/${board}/cx/job-details?reqId=${id}${rest}${hash ?? ''}`;
}
