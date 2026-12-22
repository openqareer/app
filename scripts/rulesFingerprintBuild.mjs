import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

/** Модули правил разметки; в отпечаток идут они и всё, что они импортируют из репозитория. */
const RULE_ENTRIES = [
  'server/vacancies/titleParse/rulesParse.ts',
  'server/vacancies/titleParse/rulesLevel.ts',
  'server/vacancies/titleParse/gradeRange.ts',
  'server/vacancies/titleParse/chiefInformationTitle.ts',
  'server/vacancies/titleParse/normalizeTitleKey.ts',
  'server/vacancies/titleParse/freehireClassify/classify.ts',
];
/** Сам обход, чьи разовые правки ключуются отпечатком: берётся его текст, без его зависимостей. */
const OWN_FILES = ['server/vacancies/titleParse/semanticBackfill.ts'];

export async function rulesFingerprintFiles() {
  const result = await build({
    entryPoints: RULE_ENTRIES,
    bundle: true,
    write: false,
    metafile: true,
    platform: 'node',
    format: 'esm',
    target: 'node24',
    logLevel: 'silent',
    outdir: 'unused',
  });
  const inputs = Object.keys(result.metafile.inputs).filter((file) => !file.includes('node_modules'));
  return [...new Set([...inputs, ...OWN_FILES])].sort();
}

/** Отпечаток из текста исходников, а не сборки: один и тот же в любом файле и на любой машине. */
export async function computeRulesFingerprint() {
  const hash = createHash('sha256');
  for (const file of await rulesFingerprintFiles()) {
    hash.update(`${file}\0`).update(readFileSync(file)).update('\0');
  }
  return hash.digest('hex').slice(0, 16);
}
