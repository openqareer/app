import { coverLetterPrompt } from '../../server/domain/coverLetterWriting';
import { readOpenRouterKey } from '../coach-evals/liveClients';
import { HELD_LETTERS } from './heldOut';
import { LETTERS, type Letter } from './letters';

/** Письма настоящего запроса продукта по вымышленным профилям: на них видно ложные остановки. */
const VACANCIES: Readonly<Record<'ru' | 'en', readonly string[]>> = {
  ru: [
    'Руководитель направления, Компания «Вектор»\n\nРазвиваем производство и логистику. Нужно выстроить процессы, управлять командой до 15 человек, отвечать за бюджет и сроки. Требования: опыт от 5 лет, работа с данными, внедрение систем.',
    'Ведущий специалист, Компания «Лотос»\n\nРастущая компания, цифровые продукты для бизнеса. Нужно запускать новые продукты, работать с клиентами, улучшать качество. Требования: опыт от 3 лет, английский язык.',
  ],
  en: [
    'Team Lead, Northwind\n\nWe scale digital products across Europe. You will own delivery, budget and a team of 10, and improve quality and speed. Requirements: 5+ years of experience, data skills.',
    'Senior Specialist, Harbor Labs\n\nWe build software for manufacturers and retailers. You will launch new products, talk to customers and improve processes. Requirements: 3+ years of experience, fluent English.',
  ],
};

async function write(prompt: string): Promise<string> {
  const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${readOpenRouterKey()}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'deepseek/deepseek-v4.1-flash',
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 3000,
      reasoning: { enabled: false },
      provider: { data_collection: 'deny' },
    }),
    signal: AbortSignal.timeout(90_000),
  });
  const body = (await response.json()) as { choices?: { message: { content: string } }[] };
  return body.choices?.[0]?.message.content ?? '';
}

export async function writtenLetters(): Promise<readonly Letter[]> {
  const profiles = [...new Set([...LETTERS, ...HELD_LETTERS].map(({ profile }) => profile))];
  const jobs = profiles.flatMap((profile, person) =>
    (['ru', 'en'] as const).flatMap((language) => VACANCIES[language].map((vacancy, index) => ({ id: `written-${person}-${language}-${index}`, profile, language, vacancy }))));
  const letters = await Promise.all(jobs.map(async ({ vacancy, ...job }) => ({
    ...job,
    text: await write(coverLetterPrompt({ vacancy, profile: job.profile, chosenLanguage: job.language })).catch(() => ''),
  })));
  return letters.filter(({ text }) => text.trim());
}
