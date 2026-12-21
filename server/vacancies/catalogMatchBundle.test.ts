import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { matchBundleFromManifest, readMatchBundle } from './catalogMatchBundle';

const roots: string[] = [];

function release(file: unknown): string {
  const root = mkdtempSync(join(tmpdir(), 'oq-match-'));
  roots.push(root);
  writeFileSync(join(root, 'match-bundle.json'), JSON.stringify(file));
  return root;
}

afterEach(() => {
  for (const root of roots.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe('sign-in window of the catalog pages (B889)', () => {
  it('takes the hashed entry and the styles of its chunks from the build manifest', () => {
    const manifest = {
      'src/features/site/catalogMatch.tsx': {
        file: 'assets/catalogMatch-AAA.js',
        imports: ['_MatchDialog-BBB.js', '_react-CCC.js'],
      },
      '_MatchDialog-BBB.js': {
        file: 'assets/MatchDialog-BBB.js',
        css: ['assets/MatchDialog-BBB.css'],
        imports: ['_react-CCC.js'],
      },
      '_react-CCC.js': { file: 'assets/react-CCC.js' },
    };
    expect(matchBundleFromManifest(manifest)).toEqual({
      js: '/assets/catalogMatch-AAA.js',
      css: ['/assets/MatchDialog-BBB.css'],
    });
    expect(matchBundleFromManifest({ 'index.html': { file: 'assets/index-X.js' } })).toBeNull();
  });

  it('serves what the build wrote; no file or a broken one means no window', () => {
    const written = { js: '/assets/catalogMatch-AAA.js', css: ['/assets/MatchDialog-BBB.css'] };
    expect(readMatchBundle(release(written))).toEqual(written);
    expect(readMatchBundle(join(tmpdir(), 'oq-match-absent'))).toBeNull();
    expect(readMatchBundle(release({ js: 5 }))).toBeNull();
  });
});
