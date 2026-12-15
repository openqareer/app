/**
 * Операторы SQL, которые называют таблицы пользователей и пула вместе: файл → число операторов.
 * Сейчас таких нет. Новое место — решение (B859): сначала событие или API через границу, не JOIN.
 */
export const KNOWN_BOUNDARY_CROSSINGS: Readonly<Record<string, number>> = {};

/**
 * Связи через границу, которых сканер SQL не видит: пул и пользователи читаются разными
 * запросами внутри одной транзакции или одного вызова (B857 §6). Каждая получит замену
 * перед переносом базы; список — чтобы они не потерялись.
 */
export const KNOWN_RUNTIME_COUPLINGS: Readonly<Record<string, string>> = {
  'server/domain/vacancyMechanicsRuntime.ts': 'процент и требования в одной транзакции',
  'server/companyDirectory/curation/candidateRename.ts': 'переименование компании и строки кандидатов',
  'server/data/candidateRowPurge.ts': 'удаление кандидата чистит hh_text_role_targets',
};
