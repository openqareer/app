import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { build } from 'esbuild';
import { describe, expect, it } from 'vitest';
import { slimArticle, slimArticlesPlugin } from './slimArticlesPlugin.mjs';

const article = (body, title = 'Заголовок') => `
export const POST = {
  slug: 'probation', title: '${title}', description: 'Описание', h1: 'H1', crumb: 'c', eyebrow: 'e',
  lead: '${body}', short: { text: '${body}' }, publishedAt: '2026-11-08', updatedAt: '2026-12-03',
  primaryAction: { label: 'x', href: '/signup' }, sections: [{ id: 'a', blocks: ['${body}'] }],
  faq: [{ q: '${body}', a: 'b' }], sources: [{ id: 's' }], related: ['other'], queries: ['${body}'],
};`;

async function bundleOf(body, title) {
  const dir = mkdtempSync(join(tmpdir(), 'slim-'));
  try {
    mkdirSync(join(dir, 'shared/blog/posts'), { recursive: true });
    writeFileSync(join(dir, 'shared/blog/posts/probation.ts'), article(body, title));
    writeFileSync(
      join(dir, 'entry.ts'),
      "import { POST } from './shared/blog/posts/probation';\nconsole.log(JSON.stringify(POST));",
    );
    const result = await build({
      entryPoints: [join(dir, 'entry.ts')],
      bundle: true,
      write: false,
      format: 'esm',
      platform: 'node',
      logLevel: 'silent',
      plugins: [slimArticlesPlugin()],
    });
    // Строки-комментарии esbuild содержат путь временного каталога.
    return result.outputFiles[0].text
      .split('\n')
      .filter((line) => !line.startsWith('//'))
      .join('\n');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe('статьи в бандлах обслуживания (B901)', () => {
  it('правка текста статьи не меняет бандл, правка заголовка меняет', async () => {
    const before = await bundleOf('первый текст');
    const afterBody = await bundleOf('совсем другой текст статьи');
    const afterTitle = await bundleOf('первый текст', 'Новый заголовок');
    expect(afterBody).toBe(before);
    expect(afterTitle).not.toBe(before);
    expect(before).toContain('probation');
    expect(before).not.toContain('первый текст');
  });

  it('метаданные и связанные материалы остаются, тело пустое', () => {
    const slim = slimArticle({
      slug: 'a',
      title: 't',
      description: 'd',
      updatedAt: '2026-12-03',
      related: ['b'],
      lead: 'x',
      short: { text: 'y' },
      sections: [1],
      faq: [1],
      sources: [1],
      queries: ['q'],
    });
    expect(slim).toEqual({
      slug: 'a',
      title: 't',
      description: 'd',
      updatedAt: '2026-12-03',
      related: ['b'],
      lead: '',
      sections: [],
      faq: [],
      sources: [],
      queries: [],
    });
  });
});
