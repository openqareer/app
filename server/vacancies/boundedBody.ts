/** B891: предел ответа. Самый большой замеренный список из 50 карточек — 1,7 МБ. */
const DETAIL_MAX_BYTES = 8 * 1024 * 1024;

export async function readBounded(res: Response): Promise<string> {
  return new TextDecoder().decode(await readBoundedBytes(res));
}

export async function readBoundedBytes(res: Response): Promise<Uint8Array> {
  if (!res.body) return new Uint8Array();
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    size += part.value.byteLength;
    if (size > DETAIL_MAX_BYTES) {
      await reader.cancel();
      throw Object.assign(new Error('detail body is too large'), { name: 'BodyTooLargeError' });
    }
    chunks.push(part.value);
  }
  return Buffer.concat(chunks);
}

/** Отказ вместо страницы: тело не читается; проверка Cloudflare «вы не бот» названа отдельно. */
export async function refusedResponse(
  res: Response,
): Promise<{ readonly status: number; readonly challenged?: true }> {
  await res.body?.cancel().catch(() => undefined);
  return res.headers.get('cf-mitigated') === 'challenge'
    ? { status: res.status, challenged: true }
    : { status: res.status };
}
