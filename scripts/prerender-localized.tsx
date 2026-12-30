/**
 * B874: страницы на других языках (`dist/<язык>/…html`). Главная, тарифы, «Вопросы», поддержка и
 * «О проекте» — те же компоненты с тем же приложением, что на русской. Статьи, правовые тексты и
 * 404 — без бандла: разметка, стили, меню телефона и переключатель языка.
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  LOCALIZED_ARTICLES,
  type LocalizedGuide,
  type TranslatedLanguageCode,
} from '../shared/guides/localized';
import { articleAlternateTags, localizedArticleRoutes } from '../shared/guides/localizedRoutes';
import { isOutOfSearchArticle } from '../shared/guides/localizedPaths';
import {
  localizedDocumentFile,
  localizedPath,
  SITE_LANGUAGES,
  siteLanguage,
} from '../shared/siteLanguages';
import { applyLanguageHead } from '../shared/siteLanguageHead';
import { pointSwitcherAtPairs, renderLanguageSwitcherHtml } from '../shared/publicSiteChrome';
import { GuidePage, GuidesHubPage } from '../src/features/site/GuidePage';
import { GuideTextContext, type GuideText } from '../src/features/site/guideText';
import { EnglishLegalDocument } from '../src/features/legal/EnglishLegalDocument';
import { LEGAL_META_EN, legalDocumentTitleEn } from '../src/features/legal/legalContentEn';
import { LEGAL_DOCS, legalPath } from '../shared/legalRegistry';
import { PT_CONTENT } from '../src/features/site/localized/pt';
import { PT_GUIDE_TEXT } from '../src/features/site/localized/ptGuideText';
import { DE_CONTENT } from '../src/features/site/localized/de';
import { DE_GUIDE_TEXT } from '../src/features/site/localized/deGuideText';
import { FR_CONTENT } from '../src/features/site/localized/fr';
import { FR_GUIDE_TEXT } from '../src/features/site/localized/frGuideText';
import { ES_CONTENT } from '../src/features/site/localized/es';
import { ES_GUIDE_TEXT } from '../src/features/site/localized/esGuideText';
import { EN_CONTENT } from '../src/features/site/localized/en';
import { EN_GUIDE_TEXT } from '../src/features/site/localized/enGuideText';
import { NOT_FOUND_TEXT } from '../src/features/site/localized/notFound';
import { TRANSLATED_PAGES } from '../src/features/site/translatedPages';
import { LocalizedShell, SWITCHER_SLOT } from '../src/features/site/localized/shell';
import type { PageMeta, SiteContent } from '../src/features/site/localized/types';
import { bootstrapRoot, pageHead } from './prerender-career-shell';
import { writeInterviewTemplates } from './prerender-interview-templates';
import { createTranslator, withTranslator } from '../shared/i18n/t';
import type { TranslatedLanguage } from '../shared/i18n/language';
import { messages as DE_MESSAGES } from '../shared/i18n/catalogs/de';
import { messages as EN_MESSAGES } from '../shared/i18n/catalogs/en';
import { messages as ES_MESSAGES } from '../shared/i18n/catalogs/es';
import { messages as FR_MESSAGES } from '../shared/i18n/catalogs/fr';
import { messages as PT_MESSAGES } from '../shared/i18n/catalogs/pt-BR';
import { deferEntryScript, landingTokenStats } from '../shared/landingStats';
import { LandingPage } from '../src/features/site/LandingPage';
import { landingDescription, landingTitle } from '../src/features/site/siteTitles';
import {
  SitePathContext,
  SiteLanguageStaticContext,
} from '../src/features/site/siteLanguageContext';

interface HubText {
  readonly title: string;
  readonly description: string;
  readonly crumb: string;
}

/** B921: у раздела руководств свои название и крошка, не блоговые. */
const GUIDE_HUBS: Readonly<Record<TranslatedLanguageCode, HubText>> = {
  en: {
    title: 'Guides for job seekers',
    description:
      'How to write a resume and a cover letter, and how to run an executive job search.',
    crumb: 'Guides',
  },
  de: {
    title: 'Ratgeber für Bewerber',
    description:
      'Lebenslauf und Anschreiben schreiben und die Jobsuche als Führungskraft organisieren.',
    crumb: 'Ratgeber',
  },
  es: {
    title: 'Guías para candidatos',
    description: 'Cómo hacer un currículum y cómo organizar la búsqueda de empleo para directivos.',
    crumb: 'Guías',
  },
  fr: {
    title: 'Guides pour les candidats',
    description:
      'Faire un CV, écrire une lettre de motivation et mener une recherche d’emploi de cadre dirigeant.',
    crumb: 'Guides',
  },
  'pt-br': {
    title: 'Guias para candidatos',
    description: 'Como fazer um currículo e como conduzir a busca de emprego para executivos.',
    crumb: 'Guias',
  },
};

interface Translation {
  readonly content: SiteContent;
  readonly guideText: GuideText;
  readonly hubTitle: string;
  readonly hubDescription: string;
}

/** Язык с готовыми текстами. es, pt-br и fr добавляются своими PR. */
const TRANSLATIONS: Partial<Record<TranslatedLanguageCode, Translation>> = {
  'pt-br': {
    content: PT_CONTENT,
    guideText: PT_GUIDE_TEXT,
    hubTitle: 'Artigos sobre busca de emprego',
    hubDescription:
      'Por que as candidaturas ficam sem resposta, como passar pelos sistemas de rastreamento de candidatos e o que conferir no currículo.',
  },
  en: {
    content: EN_CONTENT,
    guideText: EN_GUIDE_TEXT,
    hubTitle: 'Job search articles',
    hubDescription:
      'Why applications get no reply, how to pass applicant tracking systems and what to check in your resume.',
  },
  fr: {
    content: FR_CONTENT,
    guideText: FR_GUIDE_TEXT,
    hubTitle: 'Articles sur la recherche d’emploi',
    hubDescription:
      'Pourquoi les candidatures restent sans réponse, comment passer les logiciels de suivi et quoi vérifier dans son CV.',
  },
  de: {
    content: DE_CONTENT,
    guideText: DE_GUIDE_TEXT,
    hubTitle: 'Artikel zur Jobsuche',
    hubDescription:
      'Warum Bewerbungen unbeantwortet bleiben, wie Sie Bewerbermanagementsysteme überwinden und was Sie im Lebenslauf prüfen sollten.',
  },
  es: {
    content: ES_CONTENT,
    guideText: ES_GUIDE_TEXT,
    hubTitle: 'Artículos sobre búsqueda de empleo',
    hubDescription:
      'Por qué no contestan tus candidaturas, cómo superar los sistemas de seguimiento de candidatos y qué revisar en tu currículum.',
  },
};

export interface LocalizedAssets {
  /** Теги стилей страниц-документов (тарифы, FAQ). */
  readonly docStyles: string;
  /** Стили и предзагрузки главной: те же, что у русской. */
  readonly homeStyles: string;
  /** Стили статей: тот же файл, что у серверных русских страниц. */
  readonly articleStyles: string;
}

/** Переключатель языка: его стили не входят в стиль первой отрисовки. */
async function writeSwitcherStyles(distDirectory: string): Promise<string> {
  const source = new URL('../src/features/site/siteLanguage.css', import.meta.url);
  const css = await readFile(source, 'utf8');
  const path = `/assets/site-language-${createHash('sha256').update(css).digest('hex').slice(0, 12)}.css`;
  await mkdir(`${distDirectory}/assets`, { recursive: true });
  await writeFile(`${distDirectory}${path}`, css);
  return `<link rel="stylesheet" href="${path}">`;
}

/** Из шаблона убирается всё русское и всё, что грузит приложение. */
function staticTemplate(html: string, styles: string): string {
  return html
    .replace(/<script type="module"[^>]*><\/script>/gu, '')
    .replace(/<meta (?:property|name)="(?:og|twitter):image[^>]*>/gu, '')
    .replace('</head>', () => `${styles}</head>`)
    .replace('</body>', '<script src="/assets/oq-chrome-4.js" defer></script></body>');
}

interface Document {
  readonly code: TranslatedLanguageCode;
  /** Адрес без префикса языка. */
  readonly path: string;
  readonly meta: PageMeta;
  readonly body: React.ReactElement;
  /** Дополнительные теги в `<head>`: пары языков статьи. */
  readonly head?: string;
}

async function writeDocument(
  template: string,
  distDirectory: string,
  page: Document,
): Promise<void> {
  const address = localizedPath(page.path, page.code);
  const head = applyLanguageHead(pageHead(template, { path: address, ...page.meta }), {
    path: page.path,
    code: page.code,
  });
  const switcher = renderLanguageSwitcherHtml(SITE_LANGUAGES, address);
  const markup = renderToStaticMarkup(page.body).replace(SWITCHER_SLOT, () => switcher);
  await writeFile(
    `${distDirectory}/${localizedDocumentFile(page.code, page.path)}`,
    pointSwitcherAtPairs(
      head
        .replace('</head>', () => `${page.head ?? ''}</head>`)
        .replace('<div id="root"></div>', () => markup),
    ),
  );
}

const CATALOGS = {
  en: EN_MESSAGES,
  de: DE_MESSAGES,
  es: ES_MESSAGES,
  'pt-br': PT_MESSAGES,
  fr: FR_MESSAGES,
} as const;

interface AppDocument {
  readonly code: TranslatedLanguageCode;
  /** Адрес без префикса языка. */
  readonly path: string;
  readonly styles: string;
  /** Зовутся под словарём языка. */
  readonly meta: () => PageMeta;
  readonly body: () => React.ReactElement;
}

/**
 * B874: страница на языке — тот же компонент под словарём языка, с тем же приложением, что на
 * русской; числа и ленту сервер ставит на метки при отдаче.
 */
async function writeAppDocument(
  html: string,
  distDirectory: string,
  page: AppDocument,
): Promise<void> {
  const { code, path } = page;
  const address = localizedPath(path, code);
  const htmlLang = siteLanguage(code).htmlLang as TranslatedLanguage;
  const { meta, markup } = withTranslator(createTranslator(htmlLang, CATALOGS[code]), () => ({
    meta: page.meta(),
    markup: renderToStaticMarkup(
      <SitePathContext.Provider value={address}>
        <SiteLanguageStaticContext.Provider value={true}>
          {page.body()}
        </SiteLanguageStaticContext.Provider>
      </SitePathContext.Provider>,
    ),
  }));
  const template = deferEntryScript(
    html
      .replace(/<meta (?:property|name)="(?:og|twitter):image[^>]*>/gu, '')
      .replace('</head>', () => `${page.styles}</head>`),
  ).replace('</body>', '<script src="/assets/oq-lang-3.js" defer></script></body>');
  const head = applyLanguageHead(pageHead(template, { path: address, ...meta }), { path, code });
  // До запуска приложения слово меню остаётся ссылкой: списки `oq-chrome-4.js` знает только по-русски.
  const words = markup.replace(/<div class="ps-sl">(<a [^>]*>[^<]*<\/a>)<\/div>/gu, '$1');
  await writeFile(
    `${distDirectory}/${localizedDocumentFile(code, path)}`,
    pointSwitcherAtPairs(head.replace('<div id="root"></div>', () => bootstrapRoot(words))),
  );
}

interface AppStyles {
  readonly home: string;
  readonly doc: string;
  /** Страница без стилей документов (поддержка): только переключатель языка. */
  readonly plain: string;
}

function appDocuments(code: TranslatedLanguageCode, styles: AppStyles): AppDocument[] {
  const home: AppDocument = {
    code,
    path: '/',
    styles: styles.home,
    meta: () => ({ title: landingTitle(), description: landingDescription() }),
    body: () => <LandingPage onNavigate={() => {}} stats={landingTokenStats()} />,
  };
  const pages = Object.entries(TRANSLATED_PAGES)
    .filter(([path]) => siteLanguage(code).translatedPaths.includes(path))
    .map(([path, { Page, title, description, docStyles }]) => ({
      code,
      path,
      styles: docStyles ? styles.doc : styles.plain,
      meta: () => ({ title: title(), description: description() }),
      body: () => <Page onNavigate={() => {}} stats={landingTokenStats()} />,
    }));
  return [home, ...pages];
}

/** `/en/legal/*`: пока без бандла, как статьи. */
function legalPages(code: TranslatedLanguageCode, translation: Translation): Document[] {
  if (code !== 'en') return [];
  const shell = (mainClass: string, body: React.ReactNode): React.ReactElement => (
    <LocalizedShell
      code={code}
      chrome={translation.content.chrome}
      hasBlog={localizedArticleRoutes(code).includes('/blog')}
      mainClass={mainClass}
    >
      {body}
    </LocalizedShell>
  );
  return englishLegalPages(shell);
}

/** `/en/legal/*`: the English pack, same version and date as the Russian one. */
function englishLegalPages(
  shell: (mainClass: string, body: React.ReactNode) => React.ReactElement,
): Document[] {
  return LEGAL_DOCS.map((doc) => ({
    code: 'en' as const,
    path: legalPath(doc.slug),
    meta: {
      title: legalDocumentTitleEn(doc.slug),
      description: LEGAL_META_EN[doc.slug].description,
    },
    body: shell('legal-main-en', <EnglishLegalDocument slug={doc.slug} />),
  }));
}

/** B921: руководства вне поиска; остальным статьям — пары языков. */
function articleHead(kind: LocalizedGuide['kind'], russianPath: string): string {
  if (isOutOfSearchArticle({ kind })) return '<meta name="robots" content="noindex, follow">';
  return russianPath ? articleAlternateTags(russianPath) : '';
}

function hubTextOf(code: TranslatedLanguageCode, translation: Translation) {
  return (kind: LocalizedGuide['kind']): HubText =>
    kind === 'guides'
      ? GUIDE_HUBS[code]
      : {
          title: translation.hubTitle,
          description: translation.hubDescription,
          crumb: translation.content.chrome.blog,
        };
}

function collectionOf(
  code: TranslatedLanguageCode,
  hubText: (kind: LocalizedGuide['kind']) => HubText,
) {
  return (kind: LocalizedGuide['kind']) => {
    const { crumb } = hubText(kind);
    return { root: localizedPath(`/${kind}`, code), hubName: crumb, crumb, kind: crumb };
  };
}

function articlePages(code: TranslatedLanguageCode, translation: Translation): Document[] {
  const articles = LOCALIZED_ARTICLES.filter((article) => article.language === code);
  const kinds = [...new Set(articles.map((article) => article.kind))];
  const frame = (body: React.ReactNode): React.ReactElement => (
    <GuideTextContext.Provider value={translation.guideText}>
      <LocalizedShell
        code={code}
        chrome={translation.content.chrome}
        hasBlog={kinds.includes('blog')}
        current="blog"
        mainClass="oq-localized-article"
      >
        {body}
      </LocalizedShell>
    </GuideTextContext.Provider>
  );
  const hubText = hubTextOf(code, translation);
  const collection = collectionOf(code, hubText);
  const hubs = kinds.map((kind) => ({
    code,
    path: `/${kind}`,
    meta: {
      title: `${hubText(kind).title} · OpenQareer`,
      description: hubText(kind).description,
    },
    head: articleHead(kind, `/${kind}`),
    body: frame(
      <GuidesHubPage
        guides={articles.filter((article) => article.kind === kind)}
        title={hubText(kind).title}
        lead={hubText(kind).description}
        collection={collection(kind)}
      />,
    ),
  }));
  const single = articles.map((article) => ({
    code,
    path: `/${article.kind}/${article.slug}`,
    meta: { title: article.title, description: article.description },
    head: articleHead(
      article.kind,
      article.translationOf ? `/${article.kind}/${article.translationOf}` : '',
    ),
    body: frame(<GuidePage guide={article} collection={collection(article.kind)} />),
  }));
  return [...hubs, ...single];
}

function notFoundDocument(template: string, code: TranslatedLanguageCode): string {
  const text = NOT_FOUND_TEXT[code];
  const language = siteLanguage(code);
  const body = renderToStaticMarkup(
    <div className="ps">
      <main id="main" className="ps-wrap ps-page">
        <h1>{text.heading}</h1>
        <p>{text.text}</p>
        <p>
          <a className="ps-btn is-primary" href={localizedPath('/', code)}>
            {text.home}
          </a>
        </p>
      </main>
    </div>,
  );
  return template
    .replace(/<html lang="[^"]*"/u, `<html lang="${language.htmlLang}"`)
    .replace(/<title>[^<]*<\/title>/u, `<title>${text.title}</title>`)
    .replace(/<meta name="description"[^>]*>|<link rel="canonical"[^>]*>/gu, '')
    .replace(/<meta (?:property|name)="(?:og|twitter):[^>]*>/gu, '')
    .replace('</head>', '<meta name="robots" content="noindex"></head>')
    .replace('<div id="root"></div>', () => body);
}

export async function writeLocalizedPages(
  html: string,
  distDirectory: string,
  assets: LocalizedAssets,
): Promise<void> {
  const switcherStyles = await writeSwitcherStyles(distDirectory);
  await writeInterviewTemplates(html, distDirectory, assets.articleStyles);
  const pageStyles = `${assets.docStyles}${switcherStyles}`;
  for (const language of SITE_LANGUAGES) {
    if (language.code === 'ru') continue;
    const code = language.code;
    const pageTemplate = staticTemplate(html, pageStyles);
    const articleTemplate = staticTemplate(html, assets.articleStyles);
    await mkdir(`${distDirectory}/${code}`, { recursive: true });
    await writeFile(
      `${distDirectory}/${localizedDocumentFile(code, '/not-found')}`,
      notFoundDocument(pageTemplate, code),
    );
    const appStyles = {
      home: `${assets.homeStyles}${switcherStyles}`,
      doc: pageStyles,
      plain: switcherStyles,
    };
    for (const page of appDocuments(code, appStyles)) {
      await writeAppDocument(html, distDirectory, page);
    }
    const translation = TRANSLATIONS[code];
    if (!translation) continue;
    for (const page of legalPages(code, translation)) {
      await writeDocument(pageTemplate, distDirectory, page);
    }
    for (const page of articlePages(code, translation)) {
      await writeDocument(articleTemplate, distDirectory, page);
    }
  }
}
