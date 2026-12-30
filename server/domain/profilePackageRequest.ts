import { rewriteSourceFacts, type RewriteMemory } from './experienceFactRewrite';
import { placeLanguages, textLanguage, type ProfileLanguage } from './profileLanguage';
import type { PackageLine } from './profilePackage';
import type { ResumeDraft } from './resumeDraft';

/**
 * Вход модели для пакета правок: рассказ по предложениям, профиль с короткими ключами
 * (`e1`, `e1.3`, `p2`, `a1`) и сырые записи прошлых бесед. Ключи короче id: модель их не искажает.
 */
export interface PackagePlace {
  readonly key: string;
  readonly experienceId: string;
  readonly employer: string;
  readonly title: string;
  readonly period: string;
  readonly startDate?: string;
  readonly endDate?: string;
  readonly language: ProfileLanguage;
  readonly teamSize?: number;
  readonly tools: readonly string[];
  readonly lines: readonly PackagePlaceLine[];
}

export interface PackagePlaceLine {
  readonly key: string;
  readonly memoryId: string;
  readonly text: string;
  /** Запись пришла из беседы: её можно убрать, запись из резюме — только переписать. */
  readonly raw: boolean;
}

export interface PackageProject {
  readonly key: string;
  readonly projectId: string;
  readonly name: string;
  readonly employer: string;
  readonly url: string;
  readonly period: string;
  readonly description: string;
}

export interface PackageFact {
  readonly key: string;
  readonly memoryId: string;
  readonly text: string;
}

/** Правка прежней карточки, которую дополняет рассказ. */
export interface PackageCardLine {
  readonly key: string;
  readonly line: PackageLine;
  /** Кандидат поправил текст сам. */
  readonly edited: boolean;
}

export interface PackageRequest {
  readonly sentences: readonly { readonly key: string; readonly text: string }[];
  readonly facts: readonly PackageFact[];
  readonly places: readonly PackagePlace[];
  readonly projects: readonly PackageProject[];
  readonly skills: readonly string[];
  readonly about: readonly { readonly key: string; readonly text: string }[];
  readonly headline: string;
  readonly aboutLanguage: ProfileLanguage;
  readonly projectLanguage: ProfileLanguage;
  readonly skillLanguage: ProfileLanguage;
  /** Прошлая реплика консультанта: короткий ответ «38 человек» без неё не понять. */
  readonly question: string;
  /** `question` — уточнение прежнего пакета: второй раз о том же не спрашиваем. */
  readonly clarified: boolean;
  readonly today: string;
  /** Карточка, собранная из начала этого рассказа: основа ответа. */
  readonly card?: readonly PackageCardLine[];
  /** Ключи предложений, сказанных после карточки. */
  readonly added?: readonly string[];
  /** Ключи предложений, сказанных после вопроса `question`: ответ ищем только в них. */
  readonly replies?: readonly string[];
}

const MAX_RAW_FACTS = 150;
const RAW_ORIGINS = new Set(['candidate', 'consultant']);
const PENDING = new Set(['proposed']);

/** Предложения рассказа. Точка внутри «openqareer.com» и «2.5» предложение не заканчивает. */
export function storySentences(story: string): string[] {
  return story
    .split(/(?<=[.!?…])\s+(?=[\p{Lu}\d«"“•—-])|\n+/u)
    .map((part) => part.trim())
    .filter(Boolean);
}

const paragraphsOf = (text: string) =>
  text
    .split('\n')
    .map((part) => part.trim())
    .filter(Boolean);

function periodOf(entry: { startDate?: string; endDate?: string; current?: boolean }): string {
  return [entry.startDate, entry.current ? 'now' : entry.endDate].filter(Boolean).join(' – ');
}

/** Сырые записи бесед: подтверждённые вне резюме и те, что ещё ждут решения кандидата. */
function rawFacts(draft: ResumeDraft, memory: readonly RewriteMemory[]): readonly RewriteMemory[] {
  const waiting = memory.filter(
    (item) =>
      item.kind === 'fact' &&
      PENDING.has(item.status) &&
      RAW_ORIGINS.has(item.provenance?.kind ?? 'candidate'),
  );
  return [...rewriteSourceFacts(draft, memory), ...waiting].slice(0, MAX_RAW_FACTS);
}

function placesOf(
  draft: ResumeDraft,
  memory: ReadonlyMap<string, RewriteMemory>,
  languageOf: (experienceId: string) => ProfileLanguage,
): PackagePlace[] {
  return draft.experience.map((entry, index) => ({
    key: `e${index + 1}`,
    experienceId: entry.id,
    employer: entry.employerRealName ?? entry.employer ?? '',
    title: entry.title ?? '',
    period: periodOf(entry),
    ...(entry.startDate ? { startDate: entry.startDate } : {}),
    ...(entry.endDate && !entry.current ? { endDate: entry.endDate } : {}),
    language: languageOf(entry.id),
    ...(entry.teamSize ? { teamSize: entry.teamSize } : {}),
    tools: entry.skills ?? [],
    lines: entry.bulletMemoryIds.flatMap((memoryId, line) => {
      const item = memory.get(memoryId);
      if (!item) return [];
      const raw = RAW_ORIGINS.has(item.provenance?.kind ?? '');
      return [{ key: `e${index + 1}.${line + 1}`, memoryId, text: item.statement, raw }];
    }),
  }));
}

function writtenText(draft: ResumeDraft, statements: ReadonlyMap<string, string>): string {
  const places = draft.experience.flatMap((entry) => [
    entry.title,
    ...entry.bulletMemoryIds.map((id) => statements.get(id)),
  ]);
  return [draft.candidate.about, draft.candidate.headline, ...places].filter(Boolean).join('\n');
}

/** Прежняя карточка, ключи предложений после неё и ответа на вопрос консультанта. */
function cardOf(
  input: Pick<Parameters<typeof buildPackageRequest>[0], 'card' | 'added' | 'replies'>,
  sentences: PackageRequest['sentences'],
): Pick<PackageRequest, 'card' | 'added' | 'replies'> {
  const replies = repliesOf(input.replies, sentences);
  if (!input.card?.length) return replies;
  const added = new Set(storySentences(input.added ?? ''));
  return {
    ...replies,
    card: input.card,
    added: sentences.filter(({ text }) => added.has(text)).map(({ key }) => key),
  };
}

/** Ответы стоят в конце рассказа: «640 млн» в его начале — ещё не ответ. */
function repliesOf(
  replies: string | undefined,
  sentences: PackageRequest['sentences'],
): Pick<PackageRequest, 'replies'> {
  const count = storySentences(replies ?? '').length;
  return count > 0 ? { replies: sentences.slice(-count).map(({ key }) => key) } : {};
}

export function buildPackageRequest(input: {
  readonly draft: ResumeDraft;
  readonly memory: readonly RewriteMemory[];
  readonly story: string;
  readonly question?: string;
  readonly clarified?: boolean;
  readonly today: string;
  readonly card?: readonly PackageCardLine[];
  /** Реплики, сказанные после карточки. */
  readonly added?: string;
  /** Реплики после вопроса консультанта. */
  readonly replies?: string;
}): PackageRequest {
  // Чувствительное (здоровье, семья) в профиль не идёт и модели не показывается.
  const memory = input.memory.filter((item) => item.sensitive !== true);
  const { draft, story } = input;
  const byId = new Map(memory.map((item) => [item.id, item]));
  const statements = new Map(memory.map(({ id, statement }) => [id, statement]));
  const languages = placeLanguages(draft, statements);
  const about = draft.candidate.about ?? '';
  // Пустой профиль своего языка не имеет: его задаёт рассказ.
  const profile = textLanguage(writtenText(draft, statements));
  const fallback = profile ?? textLanguage(story) ?? 'ru';
  const languageOf = (text: string) => textLanguage(text) ?? fallback;
  const projects = draft.projects ?? [];
  const skills = (draft.skills ?? []).map(({ name }) => name);
  const sentences = storySentences(story).map((text, index) => ({ key: `s${index + 1}`, text }));
  return {
    sentences,
    facts: rawFacts(draft, memory).map(({ id, statement }, index) => ({
      ...{ key: `r${index + 1}`, memoryId: id, text: statement },
    })),
    places: placesOf(draft, byId, (id) => (profile ? (languages.get(id) ?? fallback) : fallback)),
    projects: projects.map((project, index) => ({
      key: `p${index + 1}`,
      projectId: project.id,
      name: project.name,
      employer: project.employer ?? '',
      url: project.url ?? '',
      period: periodOf(project),
      description: project.description ?? '',
    })),
    skills,
    about: paragraphsOf(about).map((text, index) => ({ key: `a${index + 1}`, text })),
    headline: draft.candidate.headline ?? '',
    aboutLanguage: languageOf(about),
    projectLanguage: languageOf(projects.map((item) => item.description ?? '').join('\n')),
    skillLanguage: languageOf(skills.join('\n')),
    question: input.question ?? '',
    clarified: input.clarified ?? false,
    today: input.today,
    ...cardOf(input, sentences),
  };
}
