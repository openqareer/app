import {
  LOCALIZED_ARTICLES,
  localizedArticlePath,
  type TranslatedLanguageCode,
} from '../../../../shared/guides/localized';
import type { RelatedLink } from '../guideText';

/** «Читайте также» переведённой статьи: только статьи того же языка. */
export function relatedArticle(
  code: TranslatedLanguageCode,
  kind: string,
): (entry: string) => RelatedLink | undefined {
  return (entry) => {
    const slug = entry.slice(entry.lastIndexOf('/') + 1);
    const article = LOCALIZED_ARTICLES.find((row) => row.language === code && row.slug === slug);
    if (!article) return undefined;
    return {
      href: localizedArticlePath(article),
      title: article.h1,
      kind,
      note: article.eyebrow,
    };
  };
}
