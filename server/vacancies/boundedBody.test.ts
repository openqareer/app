import { describe, expect, it } from 'vitest';
import { readBounded } from './boundedBody';

const MB = 1024 * 1024;

describe('B891: предел размера ответа карточки', () => {
  it('читает тело целиком, буква на стыке частей не ломается', async () => {
    const bytes = new TextEncoder().encode('Опыт');
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(bytes.slice(0, 3));
        controller.enqueue(bytes.slice(3));
        controller.close();
      },
    });
    expect(await readBounded(new Response(body))).toBe('Опыт');
    expect(await readBounded(new Response(null))).toBe('');
  });

  it('больше 8 МБ не читает: отказ и закрытое соединение', async () => {
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({
      pull(controller) {
        controller.enqueue(new Uint8Array(MB));
      },
      cancel() {
        cancelled = true;
      },
    });
    await expect(readBounded(new Response(body))).rejects.toMatchObject({
      name: 'BodyTooLargeError',
    });
    expect(cancelled).toBe(true);
  });
});
