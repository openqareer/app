import { createHash } from 'node:crypto';

const HEAD_MAX = 256 * 1_024;
const OWN_HEADERS = /^(?:message-id|date|from|to|subject|content-type)\s*:/iu;

/**
 * Одно и то же письмо, даже если отправитель прислал его ещё раз: при повторе меняются только служебные
 * заголовки пути (`Received`, `ARC-*`, `Authentication-Results`). Второй экземпляр кода остановил бы регистрацию.
 * Подтверждённое письмо не считается повтором неподтверждённого: иначе оно бы пропало.
 */
export function letterFingerprint(raw: Buffer, verified: boolean): string {
  const hash = createHash('sha256').update(verified ? '1' : '0');
  const breaks = ['\r\n\r\n', '\n\n'].map((mark) => raw.subarray(0, HEAD_MAX).indexOf(mark)).filter((index) => index >= 0);
  if (breaks.length === 0) return hash.update(raw).digest('hex');
  const end = Math.min(...breaks);
  const own = raw
    .subarray(0, end)
    .toString('latin1')
    .replace(/\r?\n[ \t]+/gu, ' ')
    .split(/\r?\n/u)
    .filter((line) => OWN_HEADERS.test(line));
  return hash.update(own.join('\n'), 'latin1').update('\0').update(raw.subarray(end)).digest('hex');
}
