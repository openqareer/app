/** Дольше этого числа кандидатов расшифрованные тексты в памяти не держим. */
const KEPT_CANDIDATES = 8;

interface Opened {
  readonly cipher: string;
  readonly text: string;
}

interface SealedStatement {
  readonly id: string;
  readonly statement_cipher: string;
}

/**
 * B955: расшифрованные факты прошлого чтения профиля. Любая запись в базу требует прочитать профиль
 * заново, а меняется в нём один факт из сотен: с тем же шифром факт второй раз не расшифровывается.
 * Хранится только последнее чтение: удалённый факт уходит со следующим, удалённый кандидат — сразу.
 */
export class OpenedStatements {
  private readonly kept = new Map<string, ReadonlyMap<string, Opened>>();

  read<Row extends SealedStatement>(
    candidateId: string,
    rows: readonly Row[],
    open: (row: Row) => string,
  ): string[] {
    const before = this.kept.get(candidateId);
    const texts = rows.map((row) => {
      const known = before?.get(row.id);
      return known?.cipher === row.statement_cipher ? known.text : open(row);
    });
    this.keep(
      candidateId,
      new Map(
        rows.map((row, index) => [row.id, { cipher: row.statement_cipher, text: texts[index]! }]),
      ),
    );
    return texts;
  }

  forget(candidateId: string): void {
    this.kept.delete(candidateId);
  }

  private keep(candidateId: string, opened: ReadonlyMap<string, Opened>): void {
    this.kept.delete(candidateId);
    this.kept.set(candidateId, opened);
    const [oldest] = this.kept.keys();
    if (this.kept.size > KEPT_CANDIDATES && oldest !== undefined) this.kept.delete(oldest);
  }
}
