// B845: русский текст кабинета вне словаря. Число по файлу может только падать.
//   npm run i18n:check             — сверка, входит в `npm run lint`
//   npm run i18n:check -- --write  — записать новое, меньшее число
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { cabinetText } from './russianText.mjs';
import { KEPT_RUSSIAN } from './russianTextExceptions.mjs';

const BASELINE = 'scripts/i18n/russianTextBaseline.json';

/** Ключ исключения — файл целиком или `файл#объявление`. */
const exceptionOf = ({ file, declaration }, kept) =>
  [`${file}#${declaration}`, file].find((key) => Object.hasOwn(kept, key));

/** Делит найденное на остаток к переводу и исключения; лишние исключения — отдельно. */
export function sortFound(found, kept) {
  const used = new Set();
  const left = found.filter((item) => {
    const key = exceptionOf(item, kept);
    if (key) used.add(key);
    return !key;
  });
  return { left, unused: Object.keys(kept).filter((key) => !used.has(key)) };
}

export function countByFile(items) {
  const counts = {};
  for (const { file } of items) counts[file] = (counts[file] ?? 0) + 1;
  return counts;
}

/** Пустой список — нового русского текста нет, а записанное число не завышено. */
export function gateProblems(left, unused, baseline) {
  const counts = countByFile(left);
  const files = [...new Set([...Object.keys(counts), ...Object.keys(baseline)])].sort();
  const changed = files.flatMap((file) => {
    const now = counts[file] ?? 0;
    const allowed = baseline[file] ?? 0;
    if (now < allowed) {
      return [`${file}: стало ${now} вместо ${allowed} — запишите: npm run i18n:check -- --write`];
    }
    if (now === allowed) return [];
    const lines = left
      .filter((item) => item.file === file)
      .map(({ line, text }) => `  ${file}:${line} ${text}`);
    return [`${file}: ${now} русских фрагментов вне t(), можно ${allowed}`, ...lines];
  });
  return [...changed, ...unused.map((key) => `${key}: исключение больше не нужно, уберите его`)];
}

const total = (counts) => Object.values(counts).reduce((sum, count) => sum + count, 0);

function main(write) {
  const { left, unused } = sortFound(cabinetText(), KEPT_RUSSIAN);
  const baseline = JSON.parse(readFileSync(BASELINE, 'utf8'));
  const counts = countByFile(left);
  const grown = Object.keys(counts).filter((file) => counts[file] > (baseline[file] ?? 0));
  if (write && grown.length === 0) {
    writeFileSync(BASELINE, `${JSON.stringify(counts, null, 2)}\n`);
    console.log(`Русских фрагментов вне словаря: ${total(counts)}`);
    return;
  }
  const problems = gateProblems(left, unused, baseline);
  if (problems.length > 0) {
    console.error(problems.join('\n'));
    process.exitCode = 1;
    return;
  }
  console.log(`Русских фрагментов вне словаря: ${total(counts)}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  main(process.argv.includes('--write'));
}
