/** Письмо в том виде, в каком его видит и отправляет кандидат: имя последней строкой, один раз. */
export function signedLetter(body: string, name: string | null | undefined): string {
  const signature = name?.trim() ?? '';
  if (!signature || !body.trim()) return body;
  const lastLine = body.trimEnd().split('\n').at(-1)?.trim() ?? '';
  const isSigned = lastLine.toLocaleLowerCase() === signature.toLocaleLowerCase();
  return isSigned ? body : `${body}\n\n${signature}`;
}
