// Пять откликов макета b795-chat-v2: те же должности, компании, даты и тексты переписки.
import { application } from '../responsesFixture';

const at = (day: string): string => `${day}T09:00:00.000Z`;

function row(
  id: string,
  title: string,
  company: string,
  sent: string,
  extra: Record<string, unknown>,
) {
  return application(id, title, company, {
    appliedAt: at(sent),
    createdAt: at(sent),
    updatedAt: at(sent),
    stageChangedAt: at(sent),
    ...extra,
  });
}

export const CHAT_PARITY_APPLICATIONS = [
  row('a-interview', 'Директор проектного офиса', 'Т-Девелопмент', '2026-12-03', {
    stage: 'responded',
    stageChangedAt: at('2026-12-08'),
    reachedStages: ['applied', 'responded'],
    whoseTurn: 'candidate',
    deliveryReceipt: { kind: 'auto_reply', value: 'ok' },
    deliveryReceiptRecordedAt: at('2026-12-03'),
  }),
  row('a-retail', 'Операционный директор', 'Гранд Ритейл', '2026-11-30', {
    stage: 'interview',
    stageChangedAt: at('2026-12-04'),
    reachedStages: ['applied', 'responded', 'interview'],
  }),
  row('a-logistics', 'Руководитель проектного офиса', 'Ладога Логистик', '2026-12-01', {
    deliveryReceipt: { kind: 'auto_reply', value: 'ok' },
    deliveryReceiptRecordedAt: at('2026-12-01'),
  }),
  row('a-pmo', 'Руководитель PMO', 'Альфа Девелопмент', '2026-12-01', {
    stage: 'saved',
    appliedAt: null,
    reachedStages: [],
    whoseTurn: 'candidate',
  }),
  // Отказ лежит в архиве: над списком нет полосы «что поправить», как в макете переписки.
  row('a-terminal', 'Операционный директор', 'Северный Терминал', '2026-11-28', {
    stage: 'archived',
    stageChangedAt: at('2026-12-02'),
    reachedStages: ['applied', 'rejected'],
    whoseTurn: null,
    deliveryReceipt: { kind: 'auto_reply', value: 'ok' },
    deliveryReceiptRecordedAt: at('2026-11-28'),
  }),
];

export const CHAT_PARITY_DIALOG = [
  {
    from: 'employer',
    text: 'Добрый день! Спасибо за отклик, хотим пригласить вас на интервью.',
    sentAt: '2026-12-05T07:30:00Z',
  },
  { from: 'candidate', text: 'Добрый день! С удовольствием.', sentAt: '2026-12-05T07:40:00Z' },
  {
    from: 'employer',
    text: 'Когда вам удобно созвониться на этой неделе?',
    sentAt: '2026-12-08T13:12:00Z',
  },
];

/** Закрытая переписка макета: одно письмо с отказом. */
export const CHAT_PARITY_REFUSAL = [
  {
    from: 'employer',
    text: 'Спасибо за отклик. Мы решили продолжить с другим кандидатом.',
    sentAt: '2026-12-02T14:45:00Z',
  },
];

const stageCounts = (entries: Record<string, number>) => ({
  saved: 0,
  applied: 0,
  responded: 0,
  interview: 0,
  offer: 0,
  rejected: 0,
  archived: 0,
  ...entries,
});

/** Сводка сервера: по ней кабинет пишет число у вкладки «Отклики 5». */
export const CHAT_PARITY_SUMMARY = {
  counts: {
    all: stageCounts({ saved: 1, applied: 1, responded: 1, interview: 1, archived: 1 }),
    auto: stageCounts({}),
    manual: stageCounts({}),
  },
  autoApplicationIds: [],
  approvedLetterIds: ['a-pmo'],
};
