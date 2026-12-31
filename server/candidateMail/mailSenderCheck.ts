const TRUSTED_CHECKER = 'mx.cloudflare.net';

/** Кавычки и скобки заголовка может заполнить отправитель: внутри них он допишет свой «dmarc=pass». */
function withoutSenderText(value: string): string {
  let result = '';
  let depth = 0;
  let quoted = false;
  for (let index = 0; index < value.length; index += 1) {
    const char = value[index];
    if (char === '\\' && (quoted || depth > 0)) index += 1;
    else if (char === '"' && depth === 0) quoted = !quoted;
    else if (quoted) continue;
    else if (char === '(') depth += 1;
    else if (char === ')') depth = Math.max(0, depth - 1);
    else if (depth === 0) result += char;
  }
  return result;
}

/**
 * Подтверждён ли домен из «От». Верим только первому `Authentication-Results`: его ставит приёмник
 * Cloudflare, остальные пришли вместе с письмом.
 */
export function isSenderVerified(
  headers: readonly { readonly key: string; readonly value: string }[],
  fromDomain: string | null,
): boolean {
  const first = headers.find((header) => header.key.toLowerCase() === 'authentication-results');
  if (!first || !fromDomain) return false;
  const [checker, ...results] = withoutSenderText(first.value).split(';').map((part) => part.trim().toLowerCase());
  if (checker !== TRUSTED_CHECKER) return false;
  const dmarc = results.filter((result) => /^dmarc\s*=/u.test(result));
  if (dmarc.length !== 1 || !/^dmarc\s*=\s*pass(?:\s|$)/u.test(dmarc[0])) return false;
  const policy = /(?:^|\s)header\.from=([a-z0-9.-]+)(?:\s|$)/u.exec(dmarc[0])?.[1];
  return policy !== undefined && (fromDomain === policy || fromDomain.endsWith(`.${policy}`));
}
