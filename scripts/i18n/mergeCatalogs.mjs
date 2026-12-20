// B845: сводит словари двух веток по ключам, когда git остановился на конфликте в shared/i18n/catalogs.
// Запуск посреди слияния, когда конфликты в коде уже решены: npm run i18n:merge
//
// Нижняя ветка уже слита в main склейкой (squash) — конфликтует и код, хотя он одинаковый.
// Тогда база слияния — сама слитая ветка:
//   tree=$(git merge-tree --write-tree --merge-base=<sha слитой ветки> HEAD origin/main)
//   git merge --ff-only $(git commit-tree $tree -p HEAD -p origin/main -m 'Merge origin/main')
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const CATALOGS = 'shared/i18n/catalogs';
const STAGE = { base: 1, ours: 2, theirs: 3 };
/** Запись po: ключ и перевод, каждый — одна или несколько строк в кавычках. */
const ENTRY = /^msgid ((?:"(?:[^"\\]|\\.)*"\n)+)msgstr ((?:"(?:[^"\\]|\\.)*"(?:\n|$))+)/gmu;

/** Переводы словаря по ключу, в том виде, в каком они записаны в файле. */
export function translationsOf(po) {
  return new Map([...po.matchAll(ENTRY)].map(([, id, text]) => [id, text.trimEnd()]));
}

const EMPTY = '""';

/**
 * Ставит в словарь `po` переводы обеих веток. Менялся в одной — берётся она; в обеих по-разному —
 * остаётся наш, а ключ попадает в `disputed`.
 */
export function mergeTranslations(po, { base, ours, theirs }) {
  const [was, mine, other] = [base, ours, theirs].map(translationsOf);
  const disputed = [];
  const merged = po.replace(ENTRY, (entry, id, text) => {
    if (id.trimEnd() === EMPTY) return entry;
    const [before, a, b] = [was, mine, other].map((texts) => texts.get(id) || undefined);
    const filled = (value) => (value === EMPTY ? undefined : value);
    let next = filled(a) ?? filled(b) ?? text.trimEnd();
    if (filled(a) && filled(b) && a !== b) {
      if (a === before) next = b;
      else if (b !== before) disputed.push({ id: id.trimEnd(), ours: a, theirs: b });
    }
    return `msgid ${id}msgstr ${next}${text.endsWith('\n') ? '\n' : ''}`;
  });
  return { merged, disputed };
}

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 2 ** 28 });

function conflicted() {
  return git('diff', '--name-only', '--diff-filter=U').split('\n').filter(Boolean);
}

function extract() {
  execFileSync('npm', ['run', '--silent', 'i18n:extract'], { stdio: 'inherit' });
}

function main() {
  const files = conflicted();
  const code = files.filter((file) => !file.startsWith(`${CATALOGS}/`));
  if (code.length > 0) {
    throw new Error(`Сначала решите конфликты в коде:\n${code.join('\n')}`);
  }
  const catalogs = files.filter((file) => file.endsWith('.po'));
  const sides = catalogs.map((file) => {
    const read = (stage) => git('show', `:${STAGE[stage]}:${file}`);
    return { file, base: read('base'), ours: read('ours'), theirs: read('theirs') };
  });
  // Извлечение берёт ключи из сведённого кода; переводы второй ветки ставятся после него.
  sides.forEach(({ file, ours }) => writeFileSync(file, ours));
  extract();
  const disputed = sides.flatMap(({ file, ...versions }) => {
    const result = mergeTranslations(readFileSync(file, 'utf8'), versions);
    writeFileSync(file, result.merged);
    return result.disputed.map((entry) => ({ file, ...entry }));
  });
  extract();
  if (disputed.length === 0) return;
  console.error('Перевод изменён в обеих ветках, оставлен наш. Проверьте:');
  for (const { file, id, ours, theirs } of disputed) {
    console.error(`${file} ${id}\n  наш: ${ours}\n  их:  ${theirs}`);
  }
  process.exitCode = 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) main();
