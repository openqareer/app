/** B891: предел ответа. Самый большой замеренный список из 50 карточек — 1,7 МБ. */
const DETAIL_MAX_BYTES = 8 * 1024 * 1024;

export async function readBounded(res: Response): Promise<string> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of res.body ?? []) {
    size += chunk.byteLength;
    if (size > DETAIL_MAX_BYTES) {
      throw Object.assign(new Error('detail body is too large'), { name: 'BodyTooLargeError' });
    }
    chunks.push(chunk);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}
