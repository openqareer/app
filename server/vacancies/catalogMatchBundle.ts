/**
 * B889: where the sign-in window of the «Вакансии» pages lives in this release. The build writes
 * a Vite manifest; the window's entry and the stylesheets it needs are read from it, so no
 * hashed name is written into the pages or the code.
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ENTRY_KEY = 'src/features/site/catalogMatch.tsx';

interface ManifestChunk {
  readonly file: string;
  readonly css?: readonly string[];
  readonly imports?: readonly string[];
}

export interface MatchBundle {
  readonly js: string;
  readonly css: readonly string[];
}

const href = (file: string): string => `/${file}`;

/** Stylesheets of the entry and of every chunk it imports, each once. */
function stylesOf(manifest: Record<string, ManifestChunk>, entry: ManifestChunk): string[] {
  const seen = new Set<string>();
  const css = new Set<string>();
  const visit = (chunk: ManifestChunk): void => {
    for (const file of chunk.css ?? []) css.add(href(file));
    for (const key of chunk.imports ?? []) {
      const next = manifest[key];
      if (next && !seen.has(key)) {
        seen.add(key);
        visit(next);
      }
    }
  };
  visit(entry);
  return [...css];
}

let cache:
  | { readonly file: string; readonly mtimeMs: number; readonly value: MatchBundle | null }
  | undefined;

/** `null` when this build has no window (a dev run, an old release): the buttons stay links. */
export function readMatchBundle(staticRoot: string): MatchBundle | null {
  const file = join(staticRoot, '.vite', 'manifest.json');
  if (!existsSync(file)) return null;
  const mtimeMs = statSync(file).mtimeMs;
  if (cache?.file === file && cache.mtimeMs === mtimeMs) return cache.value;
  let value: MatchBundle | null = null;
  try {
    const manifest = JSON.parse(readFileSync(file, 'utf8')) as Record<string, ManifestChunk>;
    const entry = manifest[ENTRY_KEY];
    if (entry) value = { js: href(entry.file), css: stylesOf(manifest, entry) };
  } catch {
    value = null;
  }
  cache = { file, mtimeMs, value };
  return value;
}
