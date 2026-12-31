import { DatabaseSync } from 'node:sqlite';
import { AuthService } from '../auth/authService';
import { SqliteAutoReplyRepository } from '../candidate/sqliteAutoReplyRepository';
import { AppCodeStore } from '../auth/appCodeStore';
import { SqlitePasskeyPersistence } from '../auth/sqlitePasskeyPersistence';
import { SqliteTwoFactorPersistence } from '../auth/sqliteTwoFactorPersistence';
import { FactCorrectionCopies } from '../data/factCorrectionCopies';
import { SealedText } from '../data/sealedText';
import type { SqliteCandidateStore } from '../data/sqliteCandidateStore';
import { SqliteDiaryCheckpointRepository } from '../data/sqliteDiaryCheckpointRepository';
import { SqliteDiaryDetailsRepository } from '../data/sqliteDiaryDetailsRepository';
import { SqliteDiaryPeopleRepository } from '../data/sqliteDiaryPeopleRepository';
import { SqliteGoalTaskSuggestionRepository } from '../data/sqliteGoalTaskSuggestionRepository';
import { SqliteKpiImportRepository } from '../data/sqliteKpiImportRepository';
import { SqliteTelegramUsernameStore } from '../notifications/telegramUsernameStore';
import { renameJournalSql } from '../companyDirectory/curation/candidateRename';
import { HH_TEXT_PRIORITY_TABLE } from '../vacancies/hhTextPriorityTable';
import { SqliteSiteVaultKeyRows } from '../auth/sqliteSiteVaultKeyRows';
import { SqliteInterviewRecordingRepository } from '../data/sqliteInterviewRecordingRepository';

/**
 * B739: таблицы, которые создаются не при сборке приложения, а лениво (первый запрос
 * маршрута), настоящей службой входа или хранилищем пула. Тест удаления аккаунта открывает
 * их сам, чтобы проверить удаление на настоящей схеме. Новая такая таблица без строки здесь
 * роняет тест «в базе приложения есть каждая таблица с владельцем».
 */
export function openSideTablesForPurgeTest(
  databasePath: string,
  encryptionKey: Buffer,
  store: SqliteCandidateStore,
): void {
  const options = { databasePath, encryptionKey };
  new AuthService({ databasePath }).close();
  void new SqliteTwoFactorPersistence(databasePath).close();
  void new SqlitePasskeyPersistence(databasePath).close();
  // B755: коды входа в приложение создаются при первом запросе кода.
  void new AppCodeStore({ databasePath }).close();
  // B1013: ключи паролей площадок создаются вместе с почтой для кодов.
  new SqliteSiteVaultKeyRows(databasePath).close();
  new SqliteDiaryDetailsRepository(options).close();
  new SqliteDiaryCheckpointRepository(options).close();
  new SqliteDiaryPeopleRepository(options).close();
  new SqliteKpiImportRepository(options).close();
  new SqliteGoalTaskSuggestionRepository(options).close();
  // B947: журнал ответов по поручению; стирается каскадом от кандидата и отклика.
  new SqliteAutoReplyRepository(options).close();
  // B642: таблицы записей интервью создаются при первом обращении к записи.
  new SqliteInterviewRecordingRepository({ databasePath }).close();
  const telegram = new DatabaseSync(databasePath);
  new SqliteTelegramUsernameStore(telegram, new SealedText(encryptionKey));
  // B796: журнал правок факта создаётся при первой правке; стирается каскадом от кандидата.
  new FactCorrectionCopies(telegram, new SealedText(encryptionKey));
  telegram.exec(HH_TEXT_PRIORITY_TABLE);
  // B817: журнал переименования компании создаётся при первом переименовании.
  telegram.exec(renameJournalSql(telegram));
  telegram.close();
  // Таблицу возобновлений разговора хранилище создаёт только при первом возобновлении.
  (
    store as unknown as { consultantHistory: { ensureResumeTable(): void } }
  ).consultantHistory.ensureResumeTable();
}
