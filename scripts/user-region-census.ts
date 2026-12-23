import { existsSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { SealedText } from '../server/data/sealedText';
import { SqliteResumeRepository } from '../server/data/sqliteResumeRepository';
import { createCities } from '../server/vacancies/vacancyCountry/cityCountry';
import { sqliteCities } from '../server/vacancies/vacancyCountry/sqliteCities';
import { emailDomainOf, profileCountryOf } from '../server/auth/userRegion/userRegionSignals';
import type { RegionSignals } from '../shared/userRegionScale';
import { censusOf, maskedCensus } from './userRegionCensus';
import { requireSqliteUsers } from './requireSqliteUsers.mjs';

/**
 * B861, шаг 4: сколько учёток попадут в ru и eu. Только чтение (база открывается readOnly),
 * на выходе одни числа. Язык, локаль и IP задним числом не восстановить, поэтому здесь только
 * домен почты и город профиля: число eu — нижняя оценка, спорных — тоже.
 * Запуск на сервере: см. описание PR (systemd-run с EnvironmentFile службы, ключ не попадает в аргументы).
 * Ключ берётся из окружения процесса и нигде не печатается; группы меньше 5 учёток печатаются как «<5».
 */
function keyFromEnvironment(): Buffer {
  const raw = process.env.OPENQAREER_DATA_ENCRYPTION_KEY;
  if (!raw) throw new Error('OPENQAREER_DATA_ENCRYPTION_KEY is not set');
  return Buffer.from(raw, 'base64');
}

const readErrors = { count: 0 };

function* accounts(database: DatabaseSync, resumes: SqliteResumeRepository): Generator<RegionSignals> {
  const cities = createCities(sqliteCities(database));
  const rows = database
    .prepare("SELECT email, candidate_id FROM users WHERE role = 'candidate' AND is_test = 0 AND candidate_id IS NOT NULL")
    .all() as Array<{ email: string | null; candidate_id: string }>;
  for (const row of rows) {
    let location: string | null = null;
    try {
      location = resumes.get(row.candidate_id)?.draft.candidate.contact?.location ?? null;
    } catch {
      readErrors.count += 1;
      location = null;
    }
    yield { emailDomain: emailDomainOf(row.email), profileCountry: profileCountryOf(location, cities) };
  }
}

const pathArgument = process.argv.slice(2).find((argument) => !argument.startsWith('--'));
// Путь в юните, а не в env-файле: без аргумента и переменных берём тот же, что у остальных служб хоста.
const HOST_DATABASE_PATH = '/var/lib/openqareer/openqareer.db';
const path =
  pathArgument ??
  process.env.OPENQAREER_USERS_DATABASE_PATH ??
  process.env.OPENQAREER_DATABASE_PATH ??
  (existsSync(HOST_DATABASE_PATH) ? HOST_DATABASE_PATH : undefined);
if (!path) throw new Error('usage: user-region-census [database path]; or OPENQAREER_DATABASE_PATH from the environment');
requireSqliteUsers();
const database = new DatabaseSync(path, { readOnly: true });
const resumes = new SqliteResumeRepository(database, new SealedText(keyFromEnvironment()));
const census = censusOf(accounts(database, resumes));
/** Много resumeReadErrors — неверный ключ или повреждённые строки: цифры тогда занижены. */
process.stdout.write(`${JSON.stringify({ ...maskedCensus(census), resumeReadErrors: readErrors.count })}\n`);
database.close();
