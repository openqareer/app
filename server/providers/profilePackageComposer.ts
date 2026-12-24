import OpenAI from 'openai';
import type { CheckedContent, PackageLine } from '../domain/profilePackage';
import { checkPackageOutput, type PackageCheck } from '../domain/profilePackageCheck';
import {
  mergePackageOutputs,
  packageCorrectionMessage,
  packageLossMessage,
  packageOutputSchema,
  packageUserMessage,
  packageInstructions,
  PROFILE_PACKAGE_JSON_SCHEMA,
  restoredOutput,
  type PackageOutput,
} from '../domain/profilePackagePrompt';
import {
  lostFromCard,
  openInCard,
  restoreCard,
  settledCard,
  withFirstNews,
} from '../domain/profilePackageCard';
import type { PackageRequest } from '../domain/profilePackageRequest';
import { withoutRoom } from '../domain/profilePackageRoom';
import { MODEL_CHAINS, resolveChain } from './modelChains';
import { modelRegistry, type ProviderId } from './modelRegistry';
import {
  assertOpenRouterModelForPersonalData,
  isOpenRouterBaseUrl,
  openRouterRouting,
} from './openRouterPrivacy';
import type { ChatCompletionClient } from './resumeStructurer';

const STAGE_TIMEOUT_MS = 90_000;
/** Без размышления ответ приходит за секунды: дольше ждать незачем. */
const QUICK_TIMEOUT_MS = 45_000;
/** Длинный рассказ с размышлением занимал до 19 тысяч токенов; на 12 тысячах ответ обрывался (23.12). */
const MAX_OUTPUT_TOKENS = 20_000;
/** GLM без размышления отвечает отказом 400. */
const REASONING_REQUIRED = 'z-ai/';
/** Просьба, а не предел: DeepSeek размышляет на 9–20 тысяч токенов, и на ответ места не остаётся (24.12). */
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

const needsThinking = ({ model }: PackageStage): boolean => model.startsWith(REASONING_REQUIRED);

async function ask(
  stage: PackageStage,
  request: PackageRequest,
  followUp: readonly { readonly role: 'assistant' | 'user'; readonly content: string }[] = [],
  // Уточнение — работа по готовому списку: без размышления оно занимает секунды.
  thinking = followUp.length === 0,
): Promise<StageAnswer> {
  if (stage.openRouter) assertOpenRouterModelForPersonalData(stage.model);
  const quick = !thinking && !needsThinking(stage);
  const response = await stage.client.chat.completions.create(
    {
      model: stage.model,
      messages: [
        { role: 'system', content: packageInstructions(request) },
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
            reasoning: quick ? { enabled: false } : { max_tokens: MAX_REASONING_TOKENS },
            usage: { include: true },
          }
        : {}),
    },
    ...(quick ? [{ timeout: QUICK_TIMEOUT_MS }] : []),
  );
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
        const answer = await this.told(stage, request);
        costUsd += answer.costUsd;
        calls += answer.calls;
        if (!answer.output) throw new Error(`invalid_answer:${answer.finish}`);
        const full = await this.fullest(stage, request, answer.output);
        costUsd += full.costUsd;
        calls += full.calls;
        const best = await this.corrected(stage, request, full.output, full.check);
        const kept = await this.keepingCard(stage, request, best);
        return {
          content: kept.content,
          model: stage.model,
          costUsd: costUsd + best.costUsd + kept.costUsd,
          calls: calls + best.calls + kept.calls,
          refused: kept.refused,
        };
      } catch (error) {
        this.onStageFailure(stage.model, error);
      }
    }
    return null;
  }

  /** Размышление съело весь ответ или время: та же модель отвечает без него, это секунды. */
  private async told(
    stage: PackageStage,
    request: PackageRequest,
  ): Promise<StageAnswer & { readonly calls: number }> {
    let spentUsd = 0;
    try {
      const answer = await ask(stage, request);
      if (answer.output || answer.finish !== 'length' || needsThinking(stage))
        return { ...answer, calls: 1 };
      spentUsd = answer.costUsd;
      this.onStageFailure(stage.model, new Error('reasoning_overrun:length'));
    } catch (error) {
      if (!(error instanceof OpenAI.APIConnectionTimeoutError) || needsThinking(stage)) throw error;
      this.onStageFailure(stage.model, error);
    }
    try {
      const answer = await ask(stage, request, [], false);
      return { ...answer, costUsd: spentUsd + answer.costUsd, calls: 2 };
    } catch (error) {
      this.onStageFailure(stage.model, error);
      return { output: null, finish: 'no_answer', costUsd: spentUsd, calls: 2 };
    }
  }

  /** Из бедного ответа недостающее не выспросить: рассказ читается заново, остаётся самый полный ответ. */
  private async fullest(stage: PackageStage, request: PackageRequest, output: PackageOutput) {
    let best = { output, check: checkPackageOutput(request, output) };
    let costUsd = 0;
    let calls = 0;
    while (best.check.sparse && calls < MAX_RETELLINGS) {
      const again = await this.askedAgain(stage, request);
      costUsd += again.costUsd;
      calls += again.calls;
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
      calls += again.calls;
      if (again.answer && size(again.answer.check) > size(best.check)) {
        return { ...again.answer, costUsd, calls };
      }
    }
    return { ...best, costUsd, calls };
  }

  /** Дополнение не теряет прежних фактов: один повтор с их перечнем, дальше — прежняя строка целиком. */
  private async keepingCard(
    stage: PackageStage,
    request: PackageRequest,
    { output, check: first }: CheckedOutput,
  ) {
    const reviewed = (
      answer: PackageOutput,
      checked: PackageCheck,
      told: readonly PackageLine[] = [],
    ) => {
      const settled = settledCard(request, answer, checked.content);
      const check = { ...checked, content: withFirstNews(request, told, settled) };
      const losses = lostFromCard(request, answer, check.content);
      return { output: answer, check, losses, open: openInCard(request, answer, check.content) };
    };
    let best = reviewed(output, first);
    let told = [...first.content.lines, ...first.overflow];
    let cut = first.overflow.length > 0;
    const finished = () => {
      const content = restoreCard(request, best.output, best.check.content, best.losses);
      const noRoom = withoutRoom(request, told, content.lines, cut);
      const refused = best.check.problems.length;
      return { content: noRoom.length > 0 ? { ...content, noRoom } : content, refused };
    };
    const { losses, open } = best;
    if (losses.length === 0 && open.length === 0) return { ...finished(), costUsd: 0, calls: 0 };
    let costUsd = 0;
    try {
      const answer = await ask(stage, request, [
        { role: 'assistant', content: JSON.stringify(output) },
        { role: 'user', content: packageLossMessage(request, losses, open) },
      ]);
      costUsd = answer.costUsd;
      if (answer.output) {
        const merged = restoredOutput(output, answer.output);
        const again = checkPackageOutput(request, merged);
        const next = reviewed(merged, again, best.check.content.lines);
        told = [...told, ...again.content.lines, ...again.overflow];
        cut ||= again.overflow.length > 0;
        const fewer =
          next.losses.length < losses.length ||
          (next.losses.length === losses.length && next.open.length < open.length);
        if (fewer) best = next;
      }
    } catch (error) {
      // Повтор не удался: потерянное вернут прежние строки.
      this.onStageFailure(stage.model, error);
    }
    return { ...finished(), costUsd, calls: 1 };
  }

  /** Небрежный ответ уточнения не спасают: тот же рассказ спрашивается ещё раз с чистого листа. */
  private async askedAgain(
    stage: PackageStage,
    request: PackageRequest,
  ): Promise<{
    readonly answer: CheckedOutput | null;
    readonly costUsd: number;
    readonly calls: number;
  }> {
    try {
      const { output, costUsd, calls } = await this.told(stage, request);
      const answer = output && { output, check: checkPackageOutput(request, output) };
      return { answer, costUsd, calls };
    } catch (error) {
      this.onStageFailure(stage.model, error);
      return { answer: null, costUsd: 0, calls: 1 };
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
