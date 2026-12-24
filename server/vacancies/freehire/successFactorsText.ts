import { htmlToFeedText } from '../../connectors/feedText';
import { elementInnerHtml } from '../htmlElement';

/**
 * Текст карточки SuccessFactors (B911). Доски собирают страницу из своих макетов: описание
 * стоит в одном или нескольких `itemprop="description"` / `class="jobdescription"` и в
 * блоках `joblayouttoken`; берётся то, что полнее. Раньше читался только первый блок.
 */
/** Длина отрезка тега ограничена: без неё один незакрытый тег разбирался бы минутами. */
const MARKED =
  /<([a-z][a-z0-9]{0,15})\b[^<>]{0,2000}?(?:itemprop\s{0,8}=\s{0,8}["']description["']|class\s{0,8}=\s{0,8}["'][^"'<>]{0,500}(?<![\w-])jobdescription(?![\w-])[^"'<>]{0,500}["'])[^<>]{0,2000}>/gi;
const TOKEN =
  /<(div)\b[^<>]{0,2000}?class\s{0,8}=\s{0,8}["'][^"'<>]{0,500}(?<![\w-])joblayouttoken(?![\w-])[^"'<>]{0,500}["'][^<>]{0,2000}>/gi;
/** Заголовок, кнопки отклика и подписка на вакансии — не описание. */
const NOT_TEXT = /itemprop\s*=\s*["']title["']|social-apply|socialbutton|emailGetter/i;

/** Тексты внешних элементов по порядку; вложенное в уже взятый элемент не повторяется. */
function elements(html: string, opening: RegExp, skip?: RegExp): string[] {
  const out: string[] = [];
  let takenTo = 0;
  for (const match of html.matchAll(opening)) {
    if (match.index < takenTo) continue;
    const element = elementInnerHtml(html, match[1]!, match);
    // Незакрытый блок — битая страница: каждый следующий перечитывал бы её до конца.
    if (!element) break;
    takenTo = element.end;
    if (skip?.test(element.content)) continue;
    const text = htmlToFeedText(element.content).trim();
    if (text) out.push(text);
  }
  return out;
}

export function isSuccessFactorsPage(html: string): boolean {
  return /class\s*=\s*["'][^"']*\bjobDisplayShell\b/.test(html);
}

export function successFactorsText(html: string): string {
  // Часть досок помечает разметкой лишь шапку, а сам текст кладёт в соседние блоки макета.
  const marked = elements(html, MARKED).join('\n\n');
  const layout = elements(html, TOKEN, NOT_TEXT).join('\n\n');
  return layout.length > marked.length ? layout : marked;
}
