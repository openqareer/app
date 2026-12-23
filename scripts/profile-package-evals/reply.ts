import { coachTurnInputSchema, type CoachTurnInput } from '../../server/domain/coach';
import { withoutProfileRecital } from '../../server/domain/profileRecital';
import { buildLiveProvider } from '../coach-evals/liveClients';
import { STORIES } from './stories';

/** Ответ консультанта на рассказ без карточки правок и с ней: `tsx scripts/profile-package-evals/reply.ts [id] [повторы]`. */
const [id = 'founder-two-products', times = '2'] = process.argv.slice(2);
const story = STORIES.find((item) => item.id === id);
if (!story) throw new Error(`нет рассказа ${id}`);
const provider = buildLiveProvider('deepseek/deepseek-v4.1-flash-1017');
const input = coachTurnInputSchema.parse({
  candidateReference: 'eval-profile-package',
  dataClass: 'synthetic',
  locale: 'ru-RU',
  phase: 'resume',
  activeRole: 'career_consultant',
  messages: [{ id: 'm1', role: 'user', content: story.story }],
  knowledgeContext: { confirmedFacts: [], documents: [], openQuestions: [] },
});

async function answer(card: boolean, attempt: number) {
  const turn: CoachTurnInput = card ? { ...input, profileEditsCard: true } : input;
  const { result } = await provider.createTurn(turn, crypto.randomUUID(), { split: 'reply' });
  const text = card ? withoutProfileRecital(result.message) : result.message;
  const words = (value: string) => value.split(/\s+/u).filter(Boolean).length;
  return `=== ${card ? 'с карточкой' : 'как сейчас'} #${attempt}: ${words(result.message)} слов → ${words(text)}\n${result.message}\n--- nextQuestion: ${result.nextQuestion ?? '—'}${card ? `\n--- на экране: ${text}` : ''}\n`;
}

const jobs = Array.from({ length: Number(times) }, (_, index) => [
  answer(false, index + 1),
  answer(true, index + 1),
]).flat();
for (const result of await Promise.allSettled(jobs)) {
  process.stdout.write(
    result.status === 'fulfilled' ? result.value : `сбой: ${String(result.reason)}\n`,
  );
}
