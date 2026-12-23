import { coachTurnInputSchema, type CoachTurnInput } from '../../server/domain/coach';
import { tellsAboutSelf } from '../../server/domain/profilePackageTrigger';
import { withoutProfileRecital } from '../../server/domain/profileRecital';
import { selectCoachPhase } from '../../server/orchestration/coachPhaseRouter';
import { buildLiveProvider } from '../coach-evals/liveClients';
import { LOOKALIKE_STORIES, REQUESTS } from './requests';
import { STORIES } from './stories';

/**
 * Просьбы и рассказы на настоящей модели: что напишет консультант и что из этого увидит кандидат.
 * «Урезан» — экран показал не всё, что написала модель. По существу ли ответ, решает читающий: `--text`.
 * `tsx scripts/profile-package-evals/requestReplies.ts [--text]` печатает таблицу, с `--text` и ответы.
 */
const provider = buildLiveProvider('deepseek/deepseek-v4.1-flash-1017');
const LIST_ITEM = /^\s*(?:[-–—•*]|\*{0,2}\d+[.)])\s*/u;
const FACTS = [
  'Место работы: менеджер продукта, «Сервис Плюс», с марта 2021 по настоящее время. Команда 9 человек.',
  'Поднял конверсию из заявки в оплату с 12 до 19 процентов за год.',
  'Провёл 60 интервью с клиентами и запустил мобильное приложение за 5 месяцев.',
  'До этого 4 года аналитик данных в «Северной рознице»: SQL, Python, отчёты по 120 магазинам.',
  'Цель: руководитель продукта в Казани или удалённо, доход от 300 000 рублей.',
];
const words = (text: string): number => text.split(/\s+/u).filter(Boolean).length;
const items = (text: string): number =>
  text.split('\n').filter((line) => LIST_ITEM.test(line)).length;

const only = process.argv.find((arg) => arg.startsWith('--id='))?.slice(5);
const cases = [
  ...REQUESTS.map(({ id, text, minItems = 0 }) => ({ id, text, minItems, story: false })),
  ...LOOKALIKE_STORIES.map(({ id, text }) => ({ id, text, minItems: 0, story: true })),
  ...STORIES.map(({ id, story }) => ({ id, text: story, minItems: 0, story: true })),
].filter(({ id }) => !only || id === only);

async function answer({ id, text, minItems, story }: (typeof cases)[number]) {
  const collects = tellsAboutSelf(text);
  const phase = selectCoachPhase({ content: text, previousPhase: null });
  const parsed = coachTurnInputSchema.parse({
    candidateReference: 'eval-profile-package',
    dataClass: 'synthetic',
    locale: /[а-яё]/iu.test(text) ? 'ru-RU' : 'en-US',
    phase,
    activeRole: 'career_consultant',
    messages: [{ id: 'm1', role: 'user', content: text }],
    knowledgeContext: {
      confirmedFacts: story
        ? []
        : FACTS.map((statement, index) => ({
            ref: `memory:f${index + 1}`,
            kind: 'fact' as const,
            domain: 'outcome' as const,
            statement,
            sourceRefs: [],
            sensitive: false,
          })),
      documents: [],
      openQuestions: [],
    },
  });
  const input: CoachTurnInput = collects ? { ...parsed, profileEditsCard: true } : parsed;
  const { result } = await provider.createTurn(input, crypto.randomUUID(), { split: 'reply' });
  const shown = collects ? withoutProfileRecital(result.message) : result.message;
  const row = [
    shown === result.message ? 'цел' : 'урезан',
    id,
    collects ? 'пакет' : '—',
    story ? 'рассказ' : 'просьба',
    phase,
    `слов ${words(result.message)}→${words(shown)}`,
    `пунктов ${items(result.message)}→${items(shown)}${minItems > 0 ? ` (ждём ${minItems})` : ''}`,
  ].join(' | ');
  const cut = shown === result.message ? '' : `\nбыло: ${result.message}`;
  return process.argv.includes('--text') ? `${row}\n${shown}${cut}\n` : `${row}${cut}`;
}

for (const outcome of await Promise.allSettled(cases.map(answer))) {
  process.stdout.write(
    `${outcome.status === 'fulfilled' ? outcome.value : `НЕТ | сбой: ${String(outcome.reason)}`}\n`,
  );
}
