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
): Promise<string> {
  return new TextDecoder().decode(await readBoundedBytes(response, maxBytes));
}

/** `onSize` получает прочитанный (или объявленный при отказе) размер ответа. */
export async function readBoundedBytes(
  response: Response,
  maxBytes: number = DEFAULT_MAX_BYTES,
  onSize: (bytes: number) => void = () => {},
): Promise<Uint8Array> {
  const contentLength = Number(response.headers.get('Content-Length'));
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    onSize(contentLength);
    await response.body?.cancel().catch(() => {});
    throw new Error('vacancy_source_response_too_large');
  }
  if (!response.body) throw new Error('vacancy_source_response_invalid');

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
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
    chunks.push(value);
  }
  onSize(totalBytes);

  const body = new Uint8Array(totalBytes);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}
