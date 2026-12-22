import { describe, expect, it } from 'vitest';
import { reviewLetterBody, type LetterGateSources } from './letterModelGate';

/** B868: факты профиля на английском, письмо русское — модель переносила слова без перевода. */
const SOURCES: LetterGateSources = {
  language: 'ru',
  candidate: [
    '## Director | Rosseti Tsifra | 2023 — 2025',
    'Participated in organizing and conducting tenders, signing contracts and managing their lifecycle.',
    'Created the Service Owner function. Managed P&L, SLA, ITIL processes, turnaround of two divisions.',
  ],
  vacancy: ['Head of Infrastructure', 'Инго Банк', 'Опыт с nginx и Kubernetes'],
};

const rules = (body: string, sources = SOURCES) =>
  reviewLetterBody(`${body}\n\nРезюме приложено.`, sources).map((item) => item.rule);

describe('reviewLetterBody: в русском письме нет обычных английских слов', () => {
  it.each([
    'Управлял бюджетом, вел tenders и полный жизненный цикл контрактов.',
    'Провёл turnaround двух подразделений.',
    'Отвечал за SLA compliance и процессы.',
    'Строил команды в cloud и enterprise.',
    'Работал как hands-on руководитель.',
  ])('останавливает: %s', (body) => {
    expect(rules(body)).toContain('english');
  });

  it.each([
    ['аббревиатуры', 'Отвечал за SLA, ITIL, P&L, DevOps и KPIs, поддержку L1/L2.'],
    [
      'названия',
      'Внедрил Zabbix и Kubernetes, работал в VK Tech и SberUniversity, строил iOS и macOS.',
    ],
    ['строчное имя продукта', 'Настраивал nginx и npm, писал под gRPC.'],
    [
      'название должности и компании целиком',
      'Откликаюсь на вакансию Head of Infrastructure в Инго Банк.',
    ],
    ['предлог внутри названия', 'Работал в Bank of America и ввёл роль Service Owner.'],
    [
      'адреса и ссылки',
      'Пишите на ivan.petrov@example.com, сайт eterapy.com, https://t.me/ivan_petrov.',
    ],
  ])('не трогает: %s', (_name, body) => {
    expect(rules(body)).not.toContain('english');
  });

  it('слово из самой вакансии не ошибка', () => {
    const sources = {
      ...SOURCES,
      vacancy: [...SOURCES.vacancy, 'Frontend и backend для e-commerce, self-service, full-time.'],
    };
    const body =
      'Развивал направление e-commerce: следил, чтобы frontend и backend работали вместе, и запускал для покупателей self-service. Работал full-time и отвечал за результат всей команды.';

    expect(rules(body, sources)).not.toContain('english');
  });

  it('английское письмо правило не трогает', () => {
    const body = 'I ran tenders and the full contract lifecycle.';

    expect(rules(body, { ...SOURCES, language: 'en' })).not.toContain('english');
  });
});
