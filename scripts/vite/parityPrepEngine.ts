import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

/** Импорт движка вопросов, который подменяется только в сборке для сверки с макетами. */
const ENGINE = '/interview/interviewPrepEngine';
const IMPORTER = '/features/b640/interview/data/prepApi.ts';
const MOCKUP = fileURLToPath(new URL('../../e2e/b640/parity/prepEngineMockup.ts', import.meta.url));

/** Сама замена видит только `prepApi.ts`: подмена импортирует настоящий движок без круга. */
export function resolveParityPrepEngine(
  source: string,
  importer: string | undefined,
): string | null {
  const fromPrep = importer?.split('?')[0]?.replace(/\\/g, '/').endsWith(IMPORTER) ?? false;
  return fromPrep && source.endsWith(ENGINE) ? MOCKUP : null;
}

/** B849: в макете «Подготовки» пять строк, движок даёт десять вопросов; фикстура подставляет свои. */
export function parityPrepEngine(enabled: boolean): Plugin {
  return {
    name: 'oq-parity-prep-engine',
    enforce: 'pre',
    resolveId: (source, importer) => (enabled ? resolveParityPrepEngine(source, importer) : null),
  };
}
