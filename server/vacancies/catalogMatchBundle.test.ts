import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { readMatchBundle } from './catalogMatchBundle';

const roots: string[] = [];

function release(manifest: unknown): string {
  const root = mkdtempSync(join(tmpdir(), 'oq-match-'));
  roots.push(root);
  mkdirSync(join(root, '.vite'));
  writeFileSync(join(root, '.vite', 'manifest.json'), JSON.stringify(manifest));
  return root;
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('sign-in window of the catalog pages (B889)', () => {
  it('reads the hashed entry and the styles of its chunks from the build manifest', () => {
    const root = release({
      'src/features/site/catalogMatch.tsx': {
        file: 'assets/catalogMatch-AAA.js',
        isEntry: true,
        imports: ['_MatchDialog-BBB.js', '_react-CCC.js'],
      },
      '_MatchDialog-BBB.js': {
        file: 'assets/MatchDialog-BBB.js',
        css: ['assets/MatchDialog-BBB.css'],
        imports: ['_react-CCC.js'],
      },
      '_react-CCC.js': { file: 'assets/react-CCC.js' },
    });
    expect(readMatchBundle(root)).toEqual({
      js: '/assets/catalogMatch-AAA.js',
      css: ['/assets/MatchDialog-BBB.css'],
    });
  });

  it('has no window when the build has no manifest or no entry: the buttons stay links', () => {
    expect(readMatchBundle(join(tmpdir(), 'oq-match-absent'))).toBeNull();
    expect(readMatchBundle(release({ 'index.html': { file: 'assets/index-X.js' } }))).toBeNull();
  });
});
