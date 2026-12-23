import OpenAI from 'openai';
import type { CheckedContent } from '../domain/profilePackage';
import { checkPackageOutput, type PackageCheck } from '../domain/profilePackageCheck';
import {
  mergePackageOutputs,
  packageCorrectionMessage,
  packageOutputSchema,
  packageUserMessage,
  PROFILE_PACKAGE_INSTRUCTIONS,
  PROFILE_PACKAGE_JSON_SCHEMA,
  type PackageOutput,
} from '../domain/profilePackagePrompt';
import type { PackageRequest } from '../domain/profilePackageRequest';
import { MODEL_CHAINS, resolveChain } from './modelChains';
import { modelRegistry, type ProviderId } from './modelRegistry';
import {
  assertOpenRouterModelForPersonalData,
  isOpenRouterBaseUrl,
  openRouterRouting,
} from './openRouterPrivacy';
import type { ChatCompletionClient } from './resumeStructurer';

const STAGE_TIMEOUT_MS = 90_000;
/** Длинный рассказ с размышлением занимал до 19 тысяч токенов; на 12 тысячах ответ обрывался (23.12). */
const MAX_OUTPUT_TOKENS = 20_000;
/** GLM без размышления отвечает отказом 400. */
const REASONING_REQUIRED = 'z-ai/';
const MAX_REASONING_TOKENS = 3_000;

export interface ComposedPackage {
  readonly content: CheckedContent;
  readonly model: string;
  readonly costUsd: number;
  readonly calls: number;
  /** Сколько строк не прошло проверку в принятом ответе. */
  readonly refused: number;
}

export interface ProfilePackageComposer {
  /** `null` — ни одна ступень не дала годного ответа. */
  compose(request: PackageRequest): Promise<ComposedPackage | null>;
}

export interface PackageStage {
  readonly model: string;
  readonly client: ChatCompletionClient;
  readonly openRouter: boolean;
}

interface CheckedOutput {
  readonly output: PackageOutput;
  readonly check: PackageCheck;
}

/** Сколько правок пакет добавляет: удаления полнотой не считаются. */
const size = ({ content }: PackageCheck): number =>
  content.lines.filter(({ kind }) => kind !== 'remove').length;

interface StageAnswer {
  readonly output: PackageOutput | null;
  /** Почему модель остановилась: обрезанный ответ видно в журнале. */
  readonly finish: string;
  readonly costUsd: number;
}

function readOutput(content: string): PackageOutput | null {
  const [first, last] = [content.indexOf('{'), content.lastIndexOf('}')];
  if (first < 0 || last <= first) return null;
  try {
    const parsed = packageOutputSchema.safeParse(JSON.parse(content.slice(first, last + 1)));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

async function ask(
  stage: PackageStage,
  request: PackageRequest,
  followUp: readonly { readonly role: 'assistant' | 'user'; readonly content: string }[] = [],
): Promise<StageAnswer> {
  if (stage.openRouter) assertOpenRouterModelForPersonalData(stage.model);
  const response = await stage.client.chat.completions.create({
    model: stage.model,
    messages: [
      { role: 'system', content: PROFILE_PACKAGE_INSTRUCTIONS },
      { role: 'user', content: packageUserMessage(request) },
      ...followUp,
    ],
    max_completion_tokens: MAX_OUTPUT_TOKENS,
    response_format: {
      type: 'json_schema' as const,
      json_schema: {
        name: 'profile_package',
        strict: true,
        schema: PROFILE_PACKAGE_JSON_SCHEMA as unknown as Record<string, unknown>,
      },
    },
    ...openRouterRouting({ personal: stage.openRouter, model: stage.model }),
    ...(stage.openRouter
      ? {
          // Уточнение — работа по готовому списку: без размышления оно занимает секунды.
          reasoning:
            followUp.length > 0 && !stage.model.startsWith(REASONING_REQUIRED)
              ? { enabled: false }
              : { max_tokens: MAX_REASONING_TOKENS },
          usage: { include: true },
        }
      : {}),
  });
  const { usage, choices } = response as {
    usage?: { cost?: number };
    choices: readonly { finish_reason?: string | null }[];
  };
  return {
    output: readOutput(response.choices[0]?.message.content ?? ''),
    finish: choices[0]?.finish_reason ?? 'none',
    costUsd: usage?.cost ?? 0,
  };
}

const MAX_CORRECTIONS = 2;
/** Столько раз длинный рассказ спрашивается заново, если правок в ответе единицы. */
const MAX_RETELLINGS = 2;

const needsCorrection = ({ incomplete, fewSkills }: PackageCheck, asked: number): boolean =>
  incomplete || (fewSkills && asked === 0);

/** Ступени по очереди; ответ, где не прошли проверку несколько строк, та же ступень исправляет. */
export class QueuedProfilePackageComposer implements ProfilePackageComposer {
  constructor(
    private readonly stages: readonly PackageStage[],
    private readonly onStageFailure: (model: string, error: unknown) => void = () => undefined,
  ) {}

  async compose(request: PackageRequest): Promise<ComposedPackage | null> {
    let costUsd = 0;
    let calls = 0;
    for (const stage of this.stages) {
      try {
        const answer = await ask(stage, request);
        costUsd += answer.costUsd;
        calls += 1;
        if (!answer.output) throw new Error(`invalid_answer:${answer.finish}`);
        const full = await this.fullest(stage, request, answer.output);
        costUsd += full.costUsd;
        calls += full.calls;
        const best = await this.corrected(stage, request, full.output, full.check);
        return {
          content: best.content,
          model: stage.model,
          costUsd: costUsd + best.costUsd,
          calls: calls + best.calls,
          refused: best.problems.length,
        };
      } catch (error) {
        this.onStageFailure(stage.model, error);
      }
    }
    return null;
  }

  /** Из бедного ответа недостающее не выспросить: рассказ читается заново, остаётся самый полный ответ. */
  private async fullest(stage: PackageStage, request: PackageRequest, output: PackageOutput) {
    let best = { output, check: checkPackageOutput(request, output) };
    let costUsd = 0;
    let calls = 0;
    while (best.check.sparse && calls < MAX_RETELLINGS) {
      const again = await this.askedAgain(stage, request);
      costUsd += again.costUsd;
      calls += 1;
      if (again.answer && size(again.answer.check) > size(best.check)) best = again.answer;
    }
    return { ...best, costUsd, calls };
  }

  /** Недостающее спрашивается ещё раз, но не больше двух; прошедшие проверку строки первого ответа остаются. */
  private async corrected(
    stage: PackageStage,
    request: PackageRequest,
    output: PackageOutput,
    first: PackageCheck,
  ) {
    let best = { output, check: first };
    let costUsd = 0;
    let calls = 0;
    // О навыках спрашиваем один раз: у полного профиля новых может и не быть.
    while (calls < MAX_CORRECTIONS && needsCorrection(best.check, calls)) {
      calls += 1;
      try {
        const answer = await ask(stage, request, [
          { role: 'assistant', content: JSON.stringify(best.output) },
          { role: 'user', content: packageCorrectionMessage(best.check.problems.slice(0, 15)) },
        ]);
        costUsd += answer.costUsd;
        if (!answer.output) break;
        const merged = mergePackageOutputs(best.output, answer.output);
        best = { output: merged, check: checkPackageOutput(request, merged) };
      } catch (error) {
        // Уточнение не удалось — прежний ответ уже годен без отброшенных строк.
        this.onStageFailure(stage.model, error);
        break;
      }
    }
    if (best.check.thin) {
      const again = await this.askedAgain(stage, request);
      costUsd += again.costUsd;
      calls += 1;
      if (again.answer && size(again.answer.check) > size(best.check)) {
        return { ...again.answer.check, costUsd, calls };
      }
    }
    return { ...best.check, costUsd, calls };
  }

  /** Небрежный ответ уточнения не спасают: тот же рассказ спрашивается ещё раз с чистого листа. */
  private async askedAgain(
    stage: PackageStage,
    request: PackageRequest,
  ): Promise<{ readonly answer: CheckedOutput | null; readonly costUsd: number }> {
    try {
      const { output, costUsd } = await ask(stage, request);
      return { answer: output && { output, check: checkPackageOutput(request, output) }, costUsd };
    } catch (error) {
      this.onStageFailure(stage.model, error);
      return { answer: null, costUsd: 0 };
    }
  }
}

export function buildProfilePackageComposer(config: {
  readonly providerCredentials?: Partial<Record<ProviderId, string>>;
  readonly onStageFailure?: (model: string, error: unknown) => void;
  /** Замер одной модели вместо цепочки. */
  readonly onlyModel?: string;
}): ProfilePackageComposer | undefined {
  const stages = resolveChain(
    MODEL_CHAINS.profilePackage,
    config.providerCredentials ?? {},
    undefined,
  ).flatMap((stage): PackageStage[] => {
    if (stage.kind === 'vertex' || (config.onlyModel && stage.route.model !== config.onlyModel))
      return [];
    const baseUrl =
      stage.route.provider === 'openai' ? undefined : modelRegistry[stage.route.provider].baseUrl;
    return [
      {
        model: stage.route.model,
        openRouter: isOpenRouterBaseUrl(baseUrl),
        client: new OpenAI({
          apiKey: stage.route.apiKey,
          ...(baseUrl ? { baseURL: baseUrl } : {}),
          timeout: STAGE_TIMEOUT_MS,
          maxRetries: 0,
        }) as unknown as ChatCompletionClient,
      },
    ];
  });
  return stages.length > 0
    ? new QueuedProfilePackageComposer(stages, config.onStageFailure)
    : undefined;
}
