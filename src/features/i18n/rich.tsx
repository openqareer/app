import { Fragment, type ReactNode } from 'react';

const TAGGED = /<(\w+)>(.*?)<\/\1>/gu;

/**
 * B845: предложение с выделением внутри остаётся одной строкой словаря — порядок слов у языков разный:
 * `rich(t('День <b>{day}</b> из {total}', values), { b: (text) => <b>{text}</b> })`.
 */
export function rich(
  text: string,
  tags: Readonly<Record<string, (text: string) => ReactNode>>,
): ReactNode {
  const parts: ReactNode[] = [];
  let end = 0;
  for (const match of text.matchAll(TAGGED)) {
    const render = tags[match[1] ?? ''];
    if (!render) continue;
    parts.push(text.slice(end, match.index), render(match[2] ?? ''));
    end = match.index + match[0].length;
  }
  parts.push(text.slice(end));
  return parts.map((part, index) => <Fragment key={index}>{part}</Fragment>);
}
