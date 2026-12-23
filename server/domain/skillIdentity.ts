import { transliterated } from './profilePackageNames';

/** Добавки, которые навык не уточняют: «GDPR Compliance» и «GDPR», «Знание 1С» и «1С». */
const FILLER =
  /\s+(?:compliance|skills?|proficiency|expertise|fundamentals|basics)\s*$|^\s*(?:knowledge\s+of|знание|владение|навыки?|соблюдение|соответствие)\s+/giu;

const compact = (text: string): string =>
  transliterated(text.toLocaleLowerCase('ru').replace(/ё/gu, 'е')).replace(
    /[^\p{L}\p{N}+#]+/gu,
    '',
  );

/** «Model Context Protocol» — это MCP; двух слов для сокращения мало, совпадения случайны. */
function initials(text: string): string | undefined {
  const words = text.match(/[\p{L}\d]+/gu) ?? [];
  return words.length >= 3 ? compact(words.map((word) => word[0]).join('')) : undefined;
}

/** «Machine Learning (ML)» и «ML (машинное обучение)»: в скобках второе имя, а не уточнение. */
function bracketed(plain: string, name: string): string[] {
  const inner = /\(([^()]+)\)/u.exec(name)?.[1];
  if (!inner) return [];
  const spelled = (short: string, full: string) => {
    const words = full.match(/[\p{L}\d]+/gu) ?? [];
    return words.length > 1 && compact(short) === compact(words.map((word) => word[0]).join(''));
  };
  return spelled(plain, inner) || spelled(inner, plain) ? [compact(inner)] : [];
}

function namesOf(name: string): { readonly full: readonly string[]; readonly short?: string } {
  const plain = name.replace(/\([^)]*\)/gu, ' ');
  const bare = plain.replace(FILLER, ' ');
  return {
    full: [compact(plain), compact(bare), ...bracketed(plain, name)].filter(Boolean),
    short: initials(bare),
  };
}

/** Один навык под разными именами. Два сокращения между собой не сравниваются: CRM бывает разный. */
export function sameSkill(left: string, right: string): boolean {
  const [a, b] = [namesOf(left), namesOf(right)];
  return (
    a.full.some((key) => b.full.includes(key)) ||
    (a.short !== undefined && b.full.includes(a.short)) ||
    (b.short !== undefined && a.full.includes(b.short))
  );
}
