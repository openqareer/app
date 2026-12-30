import { inStage } from '../vacancies/syncStages';

const DEFAULT_MAX_BYTES = 1_000_000;

export async function readBoundedJson(
  response: Response,
  maxBytes: number = DEFAULT_MAX_BYTES,
): Promise<unknown> {
  return JSON.parse(await readBoundedText(response, maxBytes));
}

export async function readBoundedText(
  response: Response,
  maxBytes: number = DEFAULT_MAX_BYTES,
  onSize?: (bytes: number) => void,
): Promise<string> {
  // Куски декодируются по ходу: общий буфер перед строкой был бы лишней копией крупного ответа.
  const decoder = new TextDecoder();
  let text = '';
  await readChunks(
    response,
    maxBytes,
    (chunk) => {
      text += decoder.decode(chunk, { stream: true });
    },
    onSize,
  );
  return text + decoder.decode();
}

export async function readBoundedBytes(
  response: Response,
  maxBytes: number = DEFAULT_MAX_BYTES,
  onSize?: (bytes: number) => void,
): Promise<Uint8Array> {
  const chunks: Uint8Array[] = [];
  const totalBytes = await readChunks(response, maxBytes, (chunk) => chunks.push(chunk), onSize);
  const body = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

/** `onSize` получает прочитанный (или объявленный при отказе) размер ответа. */
async function readChunks(
  response: Response,
  maxBytes: number,
  onChunk: (chunk: Uint8Array) => void,
  onSize: (bytes: number) => void = () => {},
): Promise<number> {
  const contentLength = Number(response.headers.get('Content-Length'));
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    onSize(contentLength);
    await response.body?.cancel().catch(() => {});
    throw new Error('vacancy_source_response_too_large');
  }
  if (!response.body) throw new Error('vacancy_source_response_invalid');

  const reader = response.body.getReader();
  let totalBytes = 0;
  while (true) {
    const { done, value } = await inStage('network', () => reader.read());
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > maxBytes) {
      onSize(totalBytes);
      await reader.cancel();
      throw new Error('vacancy_source_response_too_large');
    }
    onChunk(value);
  }
  onSize(totalBytes);
  return totalBytes;
}
