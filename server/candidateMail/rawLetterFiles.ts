import { statfsSync } from 'node:fs';
import { chmod, mkdir, open, readdir, readFile, rename, rm, stat } from 'node:fs/promises';
import { dirname, join } from 'node:path';

const ORPHAN_AFTER_MS = 60 * 60_000;
const isMissing = (error: unknown): boolean => (error as NodeJS.ErrnoException).code === 'ENOENT';

/** Без этого новое имя в каталоге может не пережить отключение питания. */
async function syncDirectory(path: string): Promise<void> {
  const directory = await open(path, 'r');
  try {
    await directory.sync();
  } finally {
    await directory.close();
  }
}

/** Зашифрованные исходники писем рядом с базой: сама база от вложений не растёт. */
export class RawLetterFiles {
  private ready = false;

  constructor(private readonly directory: string) {}

  private async prepare(): Promise<void> {
    if (this.ready) return;
    await mkdir(this.directory, { recursive: true, mode: 0o700 });
    await chmod(this.directory, 0o700);
    await syncDirectory(dirname(this.directory));
    this.ready = true;
  }

  /** После возврата файл переживёт отключение питания: строка в базе пишется только потом. */
  async write(name: string, sealed: Buffer): Promise<void> {
    await this.prepare();
    const path = join(this.directory, name);
    const draft = await open(`${path}.tmp`, 'wx', 0o600);
    try {
      await draft.writeFile(sealed);
      await draft.sync();
    } finally {
      await draft.close();
    }
    await rename(`${path}.tmp`, path);
    await syncDirectory(this.directory);
  }

  async read(name: string): Promise<Buffer | null> {
    return readFile(join(this.directory, name)).catch((error: unknown) => {
      if (isMissing(error)) return null;
      throw error;
    });
  }

  /** Уже стёртый файл — не ошибка; любая другая причина доходит до вызвавшего. */
  async remove(names: readonly string[]): Promise<void> {
    for (const name of names) await rm(join(this.directory, name), { force: true });
  }

  /** Файлы без строки остаются после обрыва между записью файла и строки. Свежие не трогаем: их строка ещё пишется. */
  async removeOrphans(known: ReadonlySet<string>, now: Date): Promise<void> {
    const names = await readdir(this.directory).catch((error: unknown) => {
      if (isMissing(error)) return [];
      throw error;
    });
    for (const name of names.filter((item) => !known.has(item))) {
      const file = await stat(join(this.directory, name)).catch((error: unknown) => {
        if (isMissing(error)) return null;
        throw error;
      });
      if (file && now.getTime() - file.mtimeMs > ORPHAN_AFTER_MS) await this.remove([name]);
    }
  }
}

export function freeBytesAt(path: string): number {
  const disk = statfsSync(path);
  return Number(disk.bavail) * Number(disk.bsize);
}
