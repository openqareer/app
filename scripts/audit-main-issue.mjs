// B884: body of the single issue about vulnerabilities already in main. Prints nothing
// when there are none; fails when npm gives no report, so the issue is never closed blindly.
import { pathToFileURL } from 'node:url';
import { blockingAdvisories, currentReport, EXCEPTIONS } from './audit-gate.mjs';

/** Fixed version(s) read from a vulnerable range such as ">=7.0.0 <7.3.2". */
export function patchedVersion(range = '') {
  const versions = range.split('||').map((part) => {
    const upper = /<(=?)\s*([\w.+-]+)/.exec(part);
    if (!upper) return null;
    return upper[1] ? `выше ${upper[2]}` : upper[2];
  });
  return versions.every(Boolean) ? versions.join(', ') : 'не выпущена';
}

export function issueText(advisories) {
  if (advisories.length === 0) return '';
  const rows = advisories
    .map((item) =>
      [item.id, item.packageName, item.severity, patchedVersion(item.range), item.title]
        .map((cell) => String(cell).replaceAll('|', '\\|'))
        .join(' | '),
    )
    .sort()
    .map((row) => `| ${row} |`);
  return [
    'Эти уязвимости уже стоят в main, нужен отдельный PR с обновлением. Общая проверка зависимостей чужие PR из-за них не останавливает (B884), проверка production-зависимостей (`npm audit --omit=dev`) остаётся строгой и останавливает.',
    '',
    '| GHSA | Пакет | Важность | Исправлено в | Описание |',
    '| --- | --- | --- | --- | --- |',
    ...rows,
    '',
    'Задача закроется сама после зелёной проверки main.',
  ].join('\n');
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const today = new Date().toISOString().slice(0, 10);
  process.stdout.write(issueText(blockingAdvisories(currentReport(), EXCEPTIONS, today)));
}
