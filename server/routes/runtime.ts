import type { TranslatedLanguageCode } from '../../shared/guides/localized';
import { dayMonth } from '../../shared/i18n/dates';
import { t } from '../../shared/i18n/t';
import { applyPriceCurrency } from '../../shared/priceCurrencyHtml';
import type { PageCurrency } from '../billing/pageCurrency';
import { AuthAccountDeletionRequestedError } from '../auth/authErrors';
import { registerMarketReportRoutes } from './marketReportRoutes';
import {
  splitAuthPath,
  type SplitAuthPath,
  type TranslatedAuthLanguage,
} from '../../shared/authLanguagePath';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { errorDiagnostics } from '../observability/errorDiagnostics';
import { isSqliteBusy } from '../data/sqliteBusyRetry';
import { join, posix } from 'node:path';
import fastifyStatic from '@fastify/static';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';
import { legalSlugFromPath } from '../../shared/legalRegistry';
import {
  LOCALIZABLE_PATHS,
  localizedDocumentFile,
  SOURCE_SITE_LANGUAGE,
  splitSitePath,
  siteLanguage,
} from '../../shared/siteLanguages';
import { applyLandingStats, deferEntryScript, stripPageHints } from '../../shared/landingStats';
import { getLandingStats } from '../landing/landingStatsCache';
import { applyLocalizedLandingStats, feedMoney, localizeFeed } from '../landing/localizedFeed';
import { registerAeoRoutes } from '../seo/aeoRoutes';
import { registerPublicCurrencyRateRoutes } from './publicCurrencyRateRoutes';
import { registerSalaryMarketRoutes } from './salaryMarketRoutes';
import { registerLocalizedSalaryRoutes } from './localizedSalaryRoutes';
import { hideForeignLinks } from './hiddenSalaryLinks';
import { registerLocalizedReportRoutes } from './localizedReportRoutes';
import { registerInterviewQuestionRoutes } from './interviewQuestionRoutes';
import { registerGuideRoutes } from './guideRoutes';
import { registerBlogRoutes } from './blogRoutes';
import { registerAuthorRoutes, type AuthorPhotoReader } from './authorRoutes';
import { CoachProviderError } from '../providers/coachProvider';
import { CandidateNotFoundError, CandidateStoreConflictError } from '../data/sqliteCandidateStore';
import {
  ApplicationNotFoundError,
  ApplicationVersionConflictError,
  CandidateDocumentNotFoundError,
} from '../data/store/errors';
import {
  CareerCommandApprovalError,
  CareerCommandConflictError,
  CareerCommandNotFoundError,
} from '../data/sqliteCareerCommandRepository';
import { CareerCommandPolicyError } from '../orchestration/careerCommandPlanner';
import type { ServerConfig } from '../config';
import { sendError } from './helpers';
import { isStorageFull } from '../data/sqliteStorageFull';
import { sendStorageFull } from './storageFullReply';
import { rateLimitMessage, retryAfterSeconds } from './rateLimitMessage';
import { redirectByLanguage } from './siteLanguageRedirects';
import { VacancyMatchUnavailable } from '../vacancies/vacancyMatchReader';

const ADMIN_DOCUMENT = 'admin.html';
const ENTRY_DOCUMENT = 'index.html';
/** Carries the live pool counter, so the tokens are replaced on every answer. */
const FAQ_DOCUMENT = 'faq.html';
/** B535: public help pages prerendered at build time. */
const HELP_DOCUMENTS: Record<string, string> = {
  '/faq': 'faq.html',
  '/support': 'support.html',
  '/about': 'about.html',
  '/authors/alexey-denisov': 'author.html',
  '/tariffs': 'tariffs.html',
  '/tools/resume': 'resume-builder.html',
  '/tools/relocation': 'relocation.html',
  '/tools/salary-calculator': 'salary-calculator.html',
};
const AUTH_DOCUMENTS: Record<string, string> = { '/login': 'login.html', '/signup': 'signup.html' };
/** B845: шапка и фон на языке страницы вместо лендинга из index.html. */
const AUTH_SHELL_DOCUMENT = 'auth-shell.html';
const SHELL_PATHS: readonly string[] = ['/reset-password', '/verify-email', '/app-sign-in'];
const NOT_FOUND_DOCUMENT = 'not-found.html';

/** Paths the client router owns; anything else is a 404, not the landing (B535). */
function isClientRoute(path: string): boolean {
  const bare = path.replace(/\/$/u, '') || '/';
  return (
    bare === '/' ||
    bare === '/index.html' ||
    bare === '/app' ||
    bare.startsWith('/app/') ||
    bare === '/admin' ||
    bare.startsWith('/admin/') ||
    ['/login', '/signup', '/reset-password', '/verify-email', '/app-sign-in'].includes(bare) ||
    splitAuthPath(bare).language !== 'ru' ||
    bare in HELP_DOCUMENTS ||
    legalSlugFromPath(bare) !== undefined
  );
}

/** `/blog`, `/blog/<slug>`, `/guides/<slug>` — статьи на другом языке. */
const ARTICLE_PATH = /^\/(?:blog|guides)(?:\/[a-z0-9-]+)?$/u;

/** B874: неизвестный адрес под префиксом языка отвечает 404 на этом языке. */
function localizedNotFoundFor(url: string, staticRoot: string): string | undefined {
  const { code } = splitSitePath(url);
  if (code === SOURCE_SITE_LANGUAGE) return undefined;
  if (translatedAuthPath(url)) return undefined;
  const document = localizedDocumentFile(code, '/not-found');
  return existsSync(join(staticRoot, document)) ? document : undefined;
}

interface AuthHead {
  readonly title: string;
  readonly description: string;
}

type HeadText = readonly [title: string, description: string];

/** Головы четырёх страниц входа по их заголовкам и описаниям. */
function authHeads(
  login: HeadText,
  signup: HeadText,
  verify: HeadText,
  reset: HeadText,
): Readonly<Record<string, AuthHead>> {
  const head = ([title, description]: HeadText): AuthHead => ({
    title: `${title} · OpenQareer`,
    description,
  });
  return {
    '/login': head(login),
    '/signup': head(signup),
    '/verify-email': head(verify),
    '/reset-password': head(reset),
  };
}

const AUTH_HEADS: Readonly<Record<TranslatedAuthLanguage, Readonly<Record<string, AuthHead>>>> = {
  en: {
    '/login': {
      title: 'Sign in · OpenQareer',
      description: 'Sign in to your OpenQareer workspace.',
    },
    '/signup': {
      title: 'Create an account · OpenQareer',
      description: 'Create an OpenQareer account and upload your resume.',
    },
    '/verify-email': {
      title: 'Confirm your email · OpenQareer',
      description: 'Enter the code from the email to confirm your address.',
    },
    '/reset-password': {
      title: 'Reset your password · OpenQareer',
      description: 'Set a new password for your OpenQareer account.',
    },
  },
  es: authHeads(
    ['Iniciar sesión', 'Entra en tu cuenta de OpenQareer.'],
    ['Crear una cuenta', 'Crea tu cuenta de OpenQareer y sube tu currículum.'],
    ['Confirmar el correo', 'Introduce el código del correo para confirmar tu dirección.'],
    ['Restablecer la contraseña', 'Define una contraseña nueva para tu cuenta de OpenQareer.'],
  ),
  'pt-br': authHeads(
    ['Entrar', 'Acesse sua conta no OpenQareer.'],
    ['Criar conta', 'Crie sua conta no OpenQareer e envie seu currículo.'],
    ['Confirmar o e-mail', 'Digite o código do e-mail para confirmar seu endereço.'],
    ['Redefinir a senha', 'Defina uma nova senha para sua conta no OpenQareer.'],
  ),
  fr: authHeads(
    ['Connexion', 'Connectez-vous à votre compte OpenQareer.'],
    ['Créer un compte', 'Créez votre compte OpenQareer et déposez votre CV.'],
    ['Confirmer votre e-mail', 'Saisissez le code reçu par e-mail pour confirmer votre adresse.'],
    [
      'Réinitialiser le mot de passe',
      'Définissez un nouveau mot de passe pour votre compte OpenQareer.',
    ],
  ),
  de: {
    '/login': {
      title: 'Anmelden · OpenQareer',
      description: 'Melden Sie sich in Ihrem OpenQareer-Konto an.',
    },
    '/signup': {
      title: 'Konto erstellen · OpenQareer',
      description: 'Erstellen Sie ein OpenQareer-Konto und laden Sie Ihren Lebenslauf hoch.',
    },
    '/verify-email': {
      title: 'E-Mail-Adresse bestätigen · OpenQareer',
      description: 'Geben Sie den Code aus der E-Mail ein, um Ihre Adresse zu bestätigen.',
    },
    '/reset-password': {
      title: 'Passwort zurücksetzen · OpenQareer',
      description: 'Legen Sie ein neues Passwort für Ihr OpenQareer-Konto fest.',
    },
  },
};

/** B874: `/en/login`, `/de/login` und родня; это страницы приложения, а не пререндер сайта. */
function translatedAuthPath(url: string): SplitAuthPath | undefined {
  const split = splitAuthPath(url.split('?')[0] ?? '');
  return split.language === 'ru' ? undefined : split;
}

/** Документ приложения с головой на языке страницы: язык, заголовок и `noindex`, без canonical и hreflang. */
function translatedAuthDocument(html: string, { language, path }: SplitAuthPath): string {
  if (language === 'ru') return html;
  const head = AUTH_HEADS[language][path];
  if (!head) return html;
  return stripPageHints(html)
    .replace(/<html lang="[^"]*"/u, `<html lang="${siteLanguage(language).htmlLang}"`)
    .replace(/<title>[^<]*<\/title>/u, () => `<title>${head.title}</title>`)
    .replace(
      /(<meta name="description" content=")[^"]*/u,
      (_m, open: string) => `${open}${head.description}`,
    )
    .replace(/<link rel="(?:canonical|alternate)"[^>]*>/gu, '')
    .replace(/<meta name="robots"[^>]*>/u, '')
    .replace('</head>', () => '<meta name="robots" content="noindex, follow"></head>');
}

/** B874: пререндер страницы на другом языке; есть только там, где есть перевод. */
function localizedDocumentFor(url: string, staticRoot: string): string | undefined {
  const { code, path: asked } = splitSitePath(url);
  // Файл главной или «Вопросов» по имени отдаётся той же страницей, иначе остались бы метки.
  const path = asked === '/index.html' ? '/' : asked === '/faq.html' ? '/faq' : asked;
  if (code === SOURCE_SITE_LANGUAGE) return undefined;
  if (!LOCALIZABLE_PATHS.includes(path) && !ARTICLE_PATH.test(path)) return undefined;
  const document = localizedDocumentFile(code, path);
  return existsSync(join(staticRoot, document)) ? document : undefined;
}

let entryCache: { mtimeMs: number; raw: string } | null = null;

/**
 * The workspace/landing document with the landing tokens replaced by the
 * cached pool reading (B535). The file is read once per release; the stats
 * come from memory, so serving it never touches the vacancy pool. B926: feed
 * salaries are shown in the currency of the page language.
 */
function entryDocumentHtml(staticRoot: string): string {
  const file = join(staticRoot, ENTRY_DOCUMENT);
  const mtimeMs = statSync(file).mtimeMs;
  if (!entryCache || entryCache.mtimeMs !== mtimeMs) {
    entryCache = { mtimeMs, raw: readFileSync(file, 'utf8') };
  }
  const stats = localizeFeed(getLandingStats(), feedMoney(SOURCE_SITE_LANGUAGE));
  return applyLandingStats(entryCache.raw, stats);
}

/** Переведённые документы с метками чисел: главная и «Вопросы», в том числе по имени файла. */
const STATS_PATHS: readonly string[] = ['/', '/index.html', '/faq', '/faq.html'];

/** B874: переведённая страница — тот же пререндер с метками, числа и ленту ставит сервер. */
function translatedStatsLanguage(url: string): TranslatedLanguageCode | undefined {
  const { code, path } = splitSitePath(url);
  return code !== 'ru' && STATS_PATHS.includes(path) ? code : undefined;
}

async function sendEntryDocument(
  request: FastifyRequest,
  reply: FastifyReply,
  document: string,
  staticRoot: string,
  pageCurrency: PageCurrency | undefined,
) {
  reply.header('Cache-Control', 'no-store, max-age=0');
  const currency = pageCurrency?.(request) ?? 'RUB';
  const asIs =
    document !== FAQ_DOCUMENT &&
    document !== ENTRY_DOCUMENT &&
    !translatedAuthPath(request.url) &&
    !translatedStatsLanguage(request.url);
  if (asIs && currency === 'RUB') return reply.sendFile(document);
  return reply
    .type('text/html; charset=utf-8')
    .send(applyPriceCurrency(entryHtml(document, staticRoot, request), currency));
}

function entryHtml(document: string, staticRoot: string, request: FastifyRequest): string {
  const url = request.url;
  if (document === FAQ_DOCUMENT) {
    return applyLandingStats(readFileSync(join(staticRoot, document), 'utf8'), getLandingStats());
  }
  const translatedAuth = translatedAuthPath(url);
  const html =
    document === ENTRY_DOCUMENT
      ? entryDocumentHtml(staticRoot)
      : readFileSync(join(staticRoot, document), 'utf8');
  if (translatedAuth) return translatedAuthDocument(html, translatedAuth);
  const translated = translatedStatsLanguage(url);
  if (translated && document !== ENTRY_DOCUMENT) {
    return applyLocalizedLandingStats(html, translated, getLandingStats(), feedMoney(translated));
  }
  if (document !== ENTRY_DOCUMENT) return html;
  // B535: only the landing defers the application bundle; deep links keep it.
  const path = url.split('?')[0] ?? '';
  const landing = path === '/' || path === '/index.html';
  if (landing) return deferEntryScript(html);
  return isWorkspacePath(path) ? brandTitle(stripPageHints(html)) : stripPageHints(html);
}

const isWorkspacePath = (path: string): boolean => path === '/app' || path.startsWith('/app/');

/**
 * B845: кабинет отвечает тем же index.html, что и лендинг. Пока не загрузился его код, вкладка
 * называется брендом: русский заголовок лендинга видел бы кабинет на любом языке.
 */
const brandTitle = (html: string): string =>
  html.replace(/<title>[^<]*<\/title>/u, '<title>OpenQareer</title>');

function authShellFor(path: string): string | undefined {
  const translated = translatedAuthPath(path);
  if (translated) return `${translated.language}/${AUTH_SHELL_DOCUMENT}`;
  return SHELL_PATHS.includes(path.replace(/\/$/u, '')) ? AUTH_SHELL_DOCUMENT : undefined;
}

/**
 * Which prerendered document answers a deep link. Only surfaces that actually
 * have their own first paint are listed; anything else keeps the workspace
 * document, and a missing file falls back to it rather than 404ing a route
 * that used to work.
 */
function entryDocumentFor(url: string, staticRoot: string): string {
  const path = url.split('?')[0] ?? '';
  if (path === '/admin' || path.startsWith('/admin/')) {
    if (existsSync(join(staticRoot, ADMIN_DOCUMENT))) return ADMIN_DOCUMENT;
  }
  const authDocument = AUTH_DOCUMENTS[path.replace(/\/$/u, '')];
  if (authDocument && existsSync(join(staticRoot, authDocument))) return authDocument;
  const shell = authShellFor(path);
  if (shell && existsSync(join(staticRoot, shell))) return shell;
  const helpDocument = HELP_DOCUMENTS[path.replace(/\/$/u, '')];
  if (helpDocument && existsSync(join(staticRoot, helpDocument))) return helpDocument;
  const legalSlug = legalSlugFromPath(path);
  if (legalSlug) {
    const document = `legal-${legalSlug}.html`;
    if (existsSync(join(staticRoot, document))) return document;
  }
  return ENTRY_DOCUMENT;
}

/**
 * Build output is not a route. `/assets/*` names a file this release either
 * published or did not, so a miss must say `404` and stop. Answering it with
 * the entry document handed the split-bundle loader an HTML page where a
 * bundle part belonged, and it dead-ended on `bad part length` (B168); the
 * same substitution broke root static files as INC-018.
 */
function isBuildAssetPath(url: string): boolean {
  const path = url.split('?')[0] ?? '';
  return path.startsWith('/assets/');
}

function hasValidation(error: unknown): error is { validation: unknown[] } {
  return (
    typeof error === 'object' &&
    error !== null &&
    'validation' in error &&
    Array.isArray(error.validation)
  );
}

function getErrorCode(error: unknown): string | undefined {
  if (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    typeof error.code === 'string'
  ) {
    return error.code;
  }
  return undefined;
}

function getErrorStatusCode(error: unknown): number | undefined {
  if (
    typeof error === 'object' &&
    error !== null &&
    'statusCode' in error &&
    typeof error.statusCode === 'number'
  ) {
    return error.statusCode;
  }
  return undefined;
}

function mappedErrorDetails(error: unknown): Record<string, unknown> | undefined {
  if (error instanceof ApplicationVersionConflictError) {
    return { currentVersion: error.currentVersion };
  }
  return undefined;
}

function sendMappedError(
  error: unknown,
  mapped: MappedError,
  request: FastifyRequest,
  reply: FastifyReply,
): FastifyReply {
  return sendError(
    reply,
    request,
    mapped.status,
    mapped.code,
    mapped.message,
    false,
    undefined,
    mappedErrorDetails(error),
  );
}

function providerMessage(code: CoachProviderError['code']): string {
  switch (code) {
    case 'provider_rate_limited':
      return 'Ответ сохранён. Модель временно достигла лимита — повторите этот ход позже.';
    case 'provider_budget_exhausted':
      return 'Ответ сохранён. Бюджет приватной модели исчерпан; администратору нужно пополнить лимит.';
    case 'provider_timeout':
      return 'Ответ сохранён. Модель не ответила вовремя — повторите этот ход.';
    case 'provider_output_invalid':
      return 'Ответ сохранён. Модель вернула неполную структуру — повторите этот ход.';
    case 'provider_unavailable':
      return 'Ответ сохранён. Модель временно недоступна — повторите этот ход позже.';
  }
}

interface MappedError {
  match(error: unknown): boolean;
  status: number;
  code: string;
  message: string;
}

const mappedErrors: MappedError[] = [
  {
    match: (e) =>
      e instanceof CandidateStoreConflictError || e instanceof CareerCommandConflictError,
    status: 409,
    code: 'candidate_state_conflict',
    message: 'Состояние кандидата изменилось. Обновите данные и повторите действие.',
  },
  {
    match: (e) => e instanceof CareerCommandApprovalError,
    status: 409,
    code: 'career_command_approval_invalid',
    message: 'Подтверждение не совпадает с командой или уже истекло.',
  },
  {
    match: (e) => e instanceof CareerCommandNotFoundError,
    status: 404,
    code: 'career_command_not_found',
    message: 'Карьерная команда не найдена.',
  },
  {
    match: (e) => e instanceof CandidateNotFoundError,
    status: 404,
    code: 'candidate_not_found',
    message: 'Профиль кандидата не найден.',
  },
  {
    // B251, S1: карточка открыта на двух устройствах, `expectedVersion` устарел.
    match: (e) => e instanceof ApplicationVersionConflictError,
    status: 409,
    code: 'application_version_conflict',
    message: 'Карточка отклика изменилась. Обновите данные и повторите действие.',
  },
  {
    match: (e) => e instanceof ApplicationNotFoundError,
    status: 404,
    code: 'application_not_found',
    message: 'Отклик не найден.',
  },
  {
    match: (e) => e instanceof CandidateDocumentNotFoundError,
    status: 404,
    code: 'document_not_found',
    message: 'Документ не найден.',
  },
];

/** B810: что видит вошедший формой или по ссылке после запроса на удаление. */
function respondDeletionRequested(
  error: unknown,
  request: FastifyRequest,
  reply: FastifyReply,
): FastifyReply | null {
  if (!(error instanceof AuthAccountDeletionRequestedError)) return null;
  const day = dayMonth(new Date(error.purgeAfter));
  return sendError(
    reply,
    request,
    403,
    'account_deletion_requested',
    t(
      'Вы запросили удаление данных: вход закрыт, {day} они сотрутся. Чтобы вернуть аккаунт, напишите на privacy@openqareer.com.',
      { day },
    ),
    false,
  );
}

function respondKnownError(
  error: unknown,
  request: FastifyRequest,
  reply: FastifyReply,
): FastifyReply | null {
  if (error instanceof ZodError || hasValidation(error)) {
    return sendError(
      reply,
      request,
      422,
      'validation_failed',
      t('Проверьте формат и длину переданных данных.'),
      false,
    );
  }
  if (error instanceof CoachProviderError) {
    request.log.warn(
      {
        providerCode: error.code,
        providerDiagnostic: error.diagnostic,
        careerRole: error.role,
      },
      'coach-provider-request-failed',
    );
    return sendError(
      reply,
      request,
      error.statusCode,
      error.code,
      providerMessage(error.code),
      error.retryable,
    );
  }
  const mapped = mappedErrors.find((entry) => entry.match(error));
  if (mapped) return sendMappedError(error, mapped, request, reply);
  if (error instanceof CareerCommandPolicyError) {
    return sendError(
      reply,
      request,
      error.code === 'invalid_approval' ? 409 : 422,
      `career_command_${error.code}`,
      'Предложение не прошло серверную policy-проверку.',
      false,
    );
  }
  return null;
}

const VACANCY_MATCH_RETRY_SECONDS = 5;

/** PRB-041: with no snapshot to fall back on the reader is asked to repeat, not told of a fault. */
function askToRepeatMatch(
  error: VacancyMatchUnavailable,
  request: FastifyRequest,
  reply: FastifyReply,
): FastifyReply {
  request.log.warn(
    { reason: error.message, waitedMs: error.waitedMs, pendingReads: error.pendingReads },
    'vacancy-match-unavailable',
  );
  reply.header('retry-after', VACANCY_MATCH_RETRY_SECONDS);
  return sendError(
    reply,
    request,
    503,
    'vacancy_match_busy',
    'Подбор вакансий сейчас считается. Повторите через несколько секунд.',
    true,
  );
}

export { isSqliteBusy };

function sendStorageBusy(
  error: unknown,
  request: FastifyRequest,
  reply: FastifyReply,
): FastifyReply {
  // База занята обслуживателем дольше busy_timeout (PRB-043): это не поломка,
  // а очередь на запись — кандидату честно называем причину и просим
  // повторить через секунды, а не «позже».
  // PRB-041: 503 за 237 мс — это не ожидание busy_timeout; без стека путь не назвать.
  request.log.warn(
    {
      errorCode: getErrorCode(error),
      errcode: (error as Error & { errcode?: number }).errcode,
      ...errorDiagnostics(error),
    },
    'request-waited-out-db-lock',
  );
  return sendError(
    reply,
    request,
    503,
    'storage_busy',
    t('Хранилище занято обновлением вакансий. Повторите через несколько секунд.'),
    true,
  );
}

function handleRouteError(
  error: unknown,
  request: FastifyRequest,
  reply: FastifyReply,
  onStorageFull?: () => unknown,
): FastifyReply {
  const known =
    respondDeletionRequested(error, request, reply) ?? respondKnownError(error, request, reply);
  if (known) return known;

  if (getErrorStatusCode(error) === 429) {
    // Срок берём у самого лимитера: окна маршрутов разные (15 минут на входе,
    // час на сбросе пароля), а прежняя константа «через минуту» звала повторять
    // раньше конца окна и получать тот же отказ (PRB-015).
    return sendError(
      reply,
      request,
      429,
      'rate_limit_exceeded',
      rateLimitMessage(retryAfterSeconds(reply.getHeader('retry-after'))),
      true,
    );
  }

  if (getErrorStatusCode(error) === 413) {
    return sendPayloadTooLarge(request, reply);
  }

  if (isStorageFull(error)) {
    void onStorageFull?.();
    return sendStorageFull(error, request, reply);
  }

  if (isSqliteBusy(error)) return sendStorageBusy(error, request, reply);
  if (error instanceof VacancyMatchUnavailable) return askToRepeatMatch(error, request, reply);
  request.log.error(
    {
      errorName: error instanceof Error ? error.name : 'UnknownError',
      errorCode: getErrorCode(error),
      ...errorDiagnostics(error),
    },
    'request-failed',
  );
  return sendError(
    reply,
    request,
    500,
    'internal_error',
    t('Сервис не завершил запрос. Повторите попытку позже.'),
    true,
  );
}

function sendPayloadTooLarge(request: FastifyRequest, reply: FastifyReply): FastifyReply {
  return sendError(
    reply,
    request,
    413,
    'payload_too_large',
    'Размер запроса превышает допустимый предел.',
    false,
  );
}

export function registerErrorHandler(app: FastifyInstance, onStorageFull?: () => unknown): void {
  app.setErrorHandler((error, request, reply) =>
    handleRouteError(error, request, reply, onStorageFull),
  );
}

/** Deep links get their surface's prerendered document; unknown API and asset paths get 404. */
function registerEntryFallback(
  app: FastifyInstance,
  config: ServerConfig,
  pageCurrency: PageCurrency | undefined,
): void {
  app.setNotFoundHandler(async (request, reply) => {
    if (request.url.startsWith('/api/')) {
      return sendError(reply, request, 404, 'route_not_found', 'Такого API-маршрута нет.', false);
    }
    if (isBuildAssetPath(request.url)) {
      return sendError(
        reply,
        request,
        404,
        'asset_not_found',
        'Такого файла в этом релизе нет.',
        false,
      );
    }
    // HEAD answers like GET (Node drops the body): crawlers and link checkers
    // probe pages with HEAD, and the landing left the static plugin in B535.
    if (request.method === 'GET' || request.method === 'HEAD') {
      if (await redirectByLanguage(app, request, reply)) return reply;
      // Each surface has its own prerendered first paint. Serving the
      // workspace document on `/admin` left administrators looking at the
      // candidate cabinet for seconds while the bundle arrived (B089).
      const send = (document: string) =>
        sendEntryDocument(request, reply, document, config.staticRoot, pageCurrency);
      const localized = localizedDocumentFor(request.url, config.staticRoot);
      if (localized) return send(localized);
      const missing = localizedNotFoundFor(request.url, config.staticRoot);
      if (missing) {
        reply.code(404);
        return send(missing);
      }
      const path = request.url.split('?')[0] ?? '';
      if (!isClientRoute(path) && existsSync(join(config.staticRoot, NOT_FOUND_DOCUMENT))) {
        reply.code(404);
        return send(NOT_FOUND_DOCUMENT);
      }
      return send(entryDocumentFor(request.url, config.staticRoot));
    }
    return sendError(reply, request, 404, 'route_not_found', 'Такого маршрута нет.', false);
  });
}

/**
 * The release folder holds the server beside the client build, and the server
 * part is not public. `*.mjs` matches the root only, so `assets/*.mjs` (the PDF
 * worker) stays served. A new server folder in `scripts/build-server.mjs` has
 * to be listed here.
 */
const SERVER_ONLY_FILES = [
  '*.mjs',
  '*.fingerprint',
  'chunks/**',
  'data/**',
  'fonts/**',
  'shared/**',
  'no-warm-reserve',
  'match-bundle.json',
  'permanent-pages.json',
];

function registerLegacyRedirects(app: FastifyInstance): void {
  app.get('/tools/country-fit', (request, reply) => {
    const qIndex = request.url.indexOf('?');
    const query = qIndex >= 0 ? request.url.slice(qIndex) : '';
    return reply.redirect(`/tools/salary-calculator${query}`, 301);
  });
}

/** Серверные публичные страницы и выгрузки: отвечают раньше файлов сборки. */
function registerPublicRoutes(
  app: FastifyInstance,
  config: ServerConfig,
  signedIn?: (request: FastifyRequest) => boolean | Promise<boolean>,
  readAuthorPhoto?: AuthorPhotoReader,
): void {
  registerLegacyRedirects(app);
  registerAeoRoutes(app);
  registerSalaryMarketRoutes(app, config);
  registerLocalizedSalaryRoutes(app, config);
  registerLocalizedReportRoutes(app, config);
  registerPublicCurrencyRateRoutes(app);
  registerInterviewQuestionRoutes(app, { ...config, signedIn });
  registerGuideRoutes(app, config);
  registerBlogRoutes(app, config);
  registerAuthorRoutes(app, { readPhoto: readAuthorPhoto });
  registerMarketReportRoutes(app, config);
}

/**
 * B881: страница с адресом-каталогом (`/en/`) или прямым файлом (`/tariffs.html`) иначе уходила бы
 * из статики как собрана, в рублях. Хук идёт до статики и пропускает такие страницы через ту же
 * подстановку цены, что и `/en`. Адрес не меняем: перенаправлений нет, значит и цикла нет.
 */
function registerDirectPages(
  app: FastifyInstance,
  config: ServerConfig,
  pageCurrency: PageCurrency | undefined,
): void {
  if (!pageCurrency) return;
  app.addHook('onRequest', async (request, reply) => {
    if (request.method !== 'GET' && request.method !== 'HEAD') return;
    const document = directDocumentFor(request.url, config.staticRoot);
    if (document)
      return sendEntryDocument(request, reply, document, config.staticRoot, pageCurrency);
  });
}

const DIRECT_IGNORED = new Set([
  FAQ_DOCUMENT,
  ENTRY_DOCUMENT,
  'salary-market.html',
  ...SERVER_ONLY_FILES,
]);

function directDocumentFor(url: string, staticRoot: string): string | undefined {
  const path = url.split('?')[0] ?? '';
  if (path === '/' || !(path.endsWith('/') || path.endsWith('.html'))) return undefined;
  // Только канонический адрес: `/./index.html` или `/a/../index.html` не должны обойти список исключений.
  if (path.includes('%') || posix.normalize(path) !== path) return undefined;
  const document = path.endsWith('/') ? `${path.slice(1)}index.html` : path.slice(1);
  if (/^(salary|report)-template-/u.test(document)) return undefined;
  if (DIRECT_IGNORED.has(document) || !existsSync(join(staticRoot, document))) return undefined;
  return document;
}

/**
 * B904 (prod 21.12): we send no `Last-Modified` — every file of a release is dated 1970 — and
 * `@fastify/send` then answers 304 to any `If-Modified-Since`. Googlebot sends its last visit
 * there, so it kept old copies of `/support`, `/tools/resume` and the legal pages, without the
 * links added since: 31 of 37 visits in 46 days. With no date of ours, the question is dropped.
 */
function ignoreModifiedSince(app: FastifyInstance): void {
  app.addHook('onRequest', async (request) => {
    delete request.raw.headers['if-modified-since'];
  });
}

export async function registerStaticDelivery(
  app: FastifyInstance,
  config: ServerConfig,
  serveStatic: boolean,
  signedIn?: (request: FastifyRequest) => boolean | Promise<boolean>,
  readAuthorPhoto?: AuthorPhotoReader,
  pageCurrency?: PageCurrency,
): Promise<void> {
  if (serveStatic) {
    ignoreModifiedSince(app);
    if (config.foreignSalary === false) hideForeignLinks(app);
    registerPublicRoutes(app, config, signedIn, readAuthorPhoto);
    registerDirectPages(app, config, pageCurrency);
    await app.register(fastifyStatic, {
      root: config.staticRoot,
      wildcard: false,
      // Sitemaps are generated in the maintenance process. Exclude the index
      // and child directory so files left in `dist` cannot shadow live routes.
      globIgnore: [
        ...SERVER_ONLY_FILES,
        'health',
        'sitemap.xml',
        'sitemaps/**',
        'llms.txt',
        'llms-full.txt',
        'salary-market.html',
        'salary-template-*.html',
        'report-template-*.html',
        // Carries pool tokens: only /faq answers it, with the numbers filled in.
        FAQ_DOCUMENT,
        ENTRY_DOCUMENT,
      ],
      etag: false,
      lastModified: false,
      cacheControl: false,
      setHeaders: (reply, filePath) => {
        reply.header(
          'Cache-Control',
          // Documents change with every release; only hashed assets are immutable.
          filePath.endsWith('.html')
            ? 'no-store, max-age=0'
            : 'public, max-age=31536000, immutable',
        );
      },
      allowedPath: (pathName) => pathName !== '/health',
    });

    registerEntryFallback(app, config, pageCurrency);
  } else {
    app.setNotFoundHandler((request, reply) =>
      sendError(reply, request, 404, 'route_not_found', 'Такого API-маршрута нет.', false),
    );
  }
}
