import type { z } from 'zod';
import type { FastifyBaseLogger } from 'fastify';
import { carriesProfileSubstance } from '../domain/resumeImport';
import { preferStructuredResume } from '../domain/resumeStructuring';
import { parsedFromBuilder, scrubBuilderPdn } from '../domain/builderResumeImport';
import { builderResumeText } from '../../shared/resumeBuilder/text';
import { modelReaderProvenance, rulesReaderProvenance } from '../domain/resumeReaderProvenance';
import type { ResumeReaderProvenance } from '../data/candidateStore';
import {
  answerWithinBudget,
  resumeStructuringBudgetMs,
  type ResumeStructurer,
} from '../providers/resumeStructurer';
import { parseResumeContent } from '../../src/features/workspace/resumeParser';
import { normalizeResumeSourceText } from '../../src/features/workspace/resumeSourceText';
import { resumeStructurerForCandidate } from './resumeLlmAccess';
import type { RouteDeps } from './deps';
import type { resumeImportSchema } from './schemas';

type ParsedResume = ReturnType<typeof parseResumeContent>;
type ModelAnswer = Promise<ParsedResume | null>;

/**
 * B919: у конструктора текст собирает сервер из полей — проверки видят то же, что попадёт в профиль.
 * B809: паспорт и реквизиты вычищаются из каждого поля до разбора, записи и ответа.
 */
export function withFormText(
  body: z.infer<typeof resumeImportSchema>,
): z.infer<typeof resumeImportSchema> {
  if (body.source !== 'builder' || !body.builder) return body;
  const builder = scrubBuilderPdn(body.builder);
  return { ...body, builder, text: builderResumeText(builder) };
}

export interface ResumeRead {
  resume: ParsedResume;
  structuredBy: 'model' | 'rules';
  reader: ResumeReaderProvenance | null;
}

export interface ImportReading {
  readonly read: ResumeRead;
  /** The model refines the first answer behind it; absent when the model already read it. */
  readonly refineWith: ResumeStructurer | undefined;
  /** The model call that missed the candidate's budget: the refinement waits for it, not for a second one. */
  readonly lateAnswer?: ModelAnswer;
}

type ImportLog = Pick<FastifyBaseLogger, 'info' | 'warn'>;

/** A model failure is never silent: the journal names the error kind, never the text of a resume. */
function askModel(structurer: ResumeStructurer, source: string, log?: ImportLog): ModelAnswer {
  return structurer.structure(source).catch((error: unknown) => {
    log?.warn(
      { errorName: error instanceof Error ? error.name : 'UnknownError' },
      'resume_import_model_failed',
    );
    return null;
  });
}

/**
 * 04.11: a document the rules can read answers at once and the model refines it behind the
 * answer. A native snapshot keeps its receipt. B811: rules that did not read the places of work
 * (an unusual layout) wait for the model too, or the first answer is a profile with no experience;
 * a model that misses the budget is not asked again and not dropped: its answer refines the
 * profile when it comes (a real PDF: 59 s and 168 s against a 45 s budget).
 */
export async function readForImport(
  deps: RouteDeps,
  body: z.infer<typeof resumeImportSchema>,
  log?: ImportLog,
): Promise<ImportReading> {
  // B919: конструктор прислал поля — разбирать их обратно из текста незачем.
  if (body.source === 'builder' && body.builder) {
    const resume = parsedFromBuilder(body.builder, body.text);
    return {
      read: { resume, structuredBy: 'rules', reader: rulesReaderProvenance() },
      refineWith: undefined,
    };
  }
  const structurer = resumeStructurerForCandidate(deps);
  if (!structurer || body.sourceReceipt) {
    return { read: await readResume(body.text, structurer), refineWith: undefined };
  }
  const rules = await readResume(body.text);
  if (carriesProfileSubstance(rules.resume) && readsPlaces(rules.resume)) {
    return { read: rules, refineWith: structurer };
  }
  const answer = askModel(structurer, normalizeResumeSourceText(body.text), log);
  const read = await readResume(body.text, structurer, answer);
  if (read.structuredBy === 'model') return { read, refineWith: undefined };
  log?.info(
    { budgetMs: resumeStructuringBudgetMs(), outcome: 'model_over_budget' },
    'resume_import_reader',
  );
  return { read, refineWith: structurer, lateAnswer: answer };
}

/**
 * The places of work came out with both their name and the role. One place the rules did not
 * understand (a sentence instead of a title) is the model's to fill in behind the answer; the
 * rest stay as the rules read them (B811).
 */
function readsPlaces(resume: ParsedResume): boolean {
  const places = resume.experience;
  const unread = places.filter((place) => place.title.trim() === '' || place.employer.trim() === '');
  return places.length > 0 && unread.length <= Math.floor(places.length / 5);
}

/**
 * Reading is delegated to the configured model when one is available, because
 * heuristics alone mis-read real exports; the deterministic parser stays the
 * floor, so a provider outage degrades the result instead of losing it.
 */
export async function readResume(
  text: string,
  structurer?: RouteDeps['resumeStructurer'],
  modelAnswer?: ModelAnswer,
): Promise<ResumeRead> {
  // Both readers must see the same document. The model was handed the raw
  // extraction while only the rules parser repaired it, so on an hh.ru export
  // the model read `Проживает : Москва`, echoed the spacing into every title and
  // lost the fields the rules parser had already found (B178).
  const source = normalizeResumeSourceText(text);
  const deterministic = parseResumeContent(source);
  if (!structurer)
    return { resume: deterministic, structuredBy: 'rules', reader: rulesReaderProvenance() };
  // Модель — улучшение, а не условие: без потолка кандидат ждал её отказа
  // шесть с половиной минут (INC-037).
  const structured = await answerWithinBudget(modelAnswer ?? askModel(structurer, source));
  if (!structured)
    return { resume: deterministic, structuredBy: 'rules', reader: rulesReaderProvenance() };
  return {
    resume: preferStructuredResume(structured, deterministic),
    structuredBy: 'model',
    reader: modelReaderProvenance(structurer),
  };
}
