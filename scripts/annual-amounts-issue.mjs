// Body of the single issue about yearly official amounts that need an update. Prints nothing
// when all are current. From 1 December the next year's amounts are expected.
import { pathToFileURL } from 'node:url';
import { ANNUAL_AMOUNTS } from '../shared/countryFit/annualAmounts.ts';

const DECEMBER = 11;

export function outdatedAmounts(amounts, now) {
  const neededYear = now.getUTCFullYear() + (now.getUTCMonth() === DECEMBER ? 1 : 0);
  return Object.entries(amounts)
    .filter(([, { year }]) => year < neededYear)
    .map(([name, item]) => ({ ...item, name, neededYear }));
}

export function issueText(outdated) {
  if (outdated.length === 0) return '';
  return [
    'Эти суммы объявляют заново на каждый год. Найдите официальную сумму и обновите `shared/countryFit/annualAmounts.ts`. Пока её нет, сумма остаётся со своим годом.',
    '',
    '| Сумма | Сейчас | Год | Нужен год | Источник |',
    '| --- | --- | --- | --- | --- |',
    ...outdated.map(
      ({ name, amount, year, neededYear, source }) =>
        `| ${name} | ${amount} | ${year} | ${neededYear} | ${source} |`,
    ),
    '',
    'Задача закроется сама после обновления.',
  ].join('\n');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  process.stdout.write(issueText(outdatedAmounts(ANNUAL_AMOUNTS, new Date())));
}
