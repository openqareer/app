import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SCRIPT = join(import.meta.dirname, 'openqareer-env-set');
const B64 = 'A'.repeat(120);

/** Каждый разрешённый ключ с примером значения; новый ключ добавляется и сюда. */
const KEYS: Readonly<Record<string, string>> = {
  CLUSTER_SPLIT_ENABLED: 'true',
  CLUSTER_SPLIT_RESUME_MS: '60000',
  CLUSTER_SPLIT_RSS_LIMIT_BYTES: '1000000',
  OPENQAREER_ABSORB_REDIRECTS: 'off',
  OPENQAREER_AGED_BOARDS_PER_TICK: '10',
  OPENQAREER_ANTHROPIC_API_KEY: 'sk-ant-abc',
  OPENQAREER_ATS_ABSENCE_REMOVAL: 'hrmos',
  OPENQAREER_ATS_OPEN_AGE: 'helixjobs,inhire',
  OPENQAREER_ATS_OPEN_AGE_PORTION: '10000',
  OPENQAREER_AUTO_APPLY_USERNAMES: 'first.test,second.test',
  OPENQAREER_BOARD_FETCH_THREAD: 'on',
  OPENQAREER_BOARD_LINKS: 'count',
  OPENQAREER_BULK_LLM_BATCH_ENABLED: 'true',
  OPENQAREER_BULK_LLM_DAY_USD: '1',
  OPENQAREER_BULK_LLM_ENABLED: 'true',
  OPENQAREER_BULK_LLM_INPUT_PER_MILLION_USD: '0.1',
  OPENQAREER_BULK_LLM_MODEL: 'deepseek/deepseek-v4-flash',
  OPENQAREER_BULK_LLM_MONTH_USD: '10',
  OPENQAREER_BULK_LLM_OUTPUT_PER_MILLION_USD: '0.2',
  OPENQAREER_BULK_LLM_PROVIDER: 'parasail/fp8',
  OPENQAREER_BULK_LLM_QUANTIZATION: 'fp8',
  OPENQAREER_BULK_LLM_REQUEST_USD: '0.01',
  OPENQAREER_BULK_LLM_RUN_USD: '1',
  OPENQAREER_BULK_LLM_TOTAL_USD: '50',
  OPENQAREER_CABINET_B640_USERNAMES: 'first.test',
  OPENQAREER_CARD_MERGE: 'off',
  OPENQAREER_CATALOG_ADDRESS_FILL: 'count',
  OPENQAREER_CITY_SECTIONS: 'off',
  OPENQAREER_CLOSE_DEAD_CARDS: 'off',
  OPENQAREER_EMPTIED_CARDS: 'off',
  OPENQAREER_COLLECTOR_BUFFER: 'on',
  OPENQAREER_COMPANY_SOURCES: 'count',
  OPENQAREER_EMPTY_BOARD_PAGES: '300',
  OPENQAREER_CPU_PROFILE: '1',
  OPENQAREER_ENGLISH_USERNAMES: '*',
  OPENQAREER_EXA_API_KEY: 'exa-abc',
  OPENQAREER_EXPIRED_PURGE: 'dry',
  OPENQAREER_EXPIRED_PURGE_BEFORE: '2026-12-25',
  OPENQAREER_EXPIRED_PURGE_PER_DAY: '0',
  OPENQAREER_EXPIRED_PURGE_TOTAL: '0',
  OPENQAREER_EXPIRED_PURGE_UNLINKED: '0',
  OPENQAREER_FOREIGN_SOURCES: 'count',
  OPENQAREER_FORMS_TUNNEL_DISABLED: 'lever,jazzhr',
  OPENQAREER_GSC_SERVICE_ACCOUNT_B64: B64,
  OPENQAREER_HEAD_RECHECK: 'count',
  OPENQAREER_HH_WORK_FORMAT: 'off',
  OPENQAREER_HIDE_NO_TEXT: 'count',
  OPENQAREER_PAGE_CHECK_PER_TICK: '300',
  OPENQAREER_INDEXNOW_CARDS: 'off',
  OPENQAREER_CAREERPLUG_NEW_CARDS_PER_DAY: '2000',
  OPENQAREER_JAZZHR_NEW_CARDS_PER_DAY: '2000',
  OPENQAREER_PAYCOM_NEW_CARDS_PER_DAY: '5000',
  OPENQAREER_LANDING_WINDOWS: 'off',
  OPENQAREER_PAYCOR_NAMES: 'count',
  OPENQAREER_SAME_WORK: 'count',
  OPENQAREER_PLATFORMS_NEW_CARDS_PER_DAY: '0',
  OPENQAREER_LIST_REMOVALS_PER_DAY: '0',
  OPENQAREER_LINKEDIN_POOL_EXECUTOR_ACCOUNT_ID: 'account-1',
  OPENQAREER_LINKEDIN_POOL_EXECUTOR_ENABLED: 'true',
  OPENQAREER_LINKEDIN_POOL_EXECUTOR_MODE: 'manual',
  OPENQAREER_LINKEDIN_POOL_EXECUTOR_TIMEZONE: 'Europe/Moscow',
  OPENQAREER_LINK_REVIEW_AGENT_ON: '1',
  OPENQAREER_LINK_REVIEW_DAILY_CALLS: '100',
  OPENQAREER_LINK_REVIEW_DAILY_USD: '0.5',
  OPENQAREER_MATCH_LEAD: 'off',
  OPENQAREER_MATCH_MODE: 'shadow',
  OPENQAREER_MATCH_ROW_MOVE: 'off',
  OPENQAREER_LIST_PAGE: 'count',
  OPENQAREER_ADP_LIST_ONCE: 'count',
  OPENQAREER_BOARD_NAMES: 'count',
  OPENQAREER_BOARD_NAMES_LIMIT: '50',
  OPENQAREER_FOREIGN_SALARY: 'on',
  OPENQAREER_MCF_PARTS: 'off',
  OPENQAREER_ORACLE_TWIN_ROWS: 'count',
  OPENQAREER_PLACE_COUNTRY: 'off',
  OPENQAREER_PLATFORM_CATHO: 'on',
  OPENQAREER_PLATFORM_CATHO_MAX: '2000',
  OPENQAREER_PLATFORM_CBOP: 'on',
  OPENQAREER_PLATFORM_CBOP_MAX: '2000',
  OPENQAREER_SF_CLOSED: 'count',
  OPENQAREER_SF_CLOSED_LIMIT: '50',
  OPENQAREER_SILENT_ARCHIVE: 'off',
  OPENQAREER_SITEMAP_CARDS: 'off',
  OPENQAREER_SITEMAP_WINDOWS: 'off',
  OPENQAREER_SITE_PAGE_REMOVAL: 'off',
  OPENQAREER_PLATFORM_EURES: 'on',
  OPENQAREER_PLATFORM_EURES_MAX: '4000',
  OPENQAREER_PLATFORM_JOBBANKCA: 'on',
  OPENQAREER_PLATFORM_JOBBANKCA_MAX: '4000',
  OPENQAREER_PLATFORM_JOBKOREA: 'on',
  OPENQAREER_PLATFORM_JOBKOREA_MAX: '2000',
  OPENQAREER_PLATFORM_JOBSCH: 'on',
  OPENQAREER_PLATFORM_JOBSCH_MAX: '2000',
  OPENQAREER_PLATFORM_JOBTECH: 'on',
  OPENQAREER_PLATFORM_JOBTECH_MAX: '4000',
  OPENQAREER_PLATFORM_LANE: 'off',
  OPENQAREER_PLATFORM_SARAMIN: 'on',
  OPENQAREER_PLATFORM_SARAMIN_MAX: '2000',
  OPENQAREER_PLATFORM_SHINE: 'on',
  OPENQAREER_PLATFORM_SHINE_MAX: '2000',
  OPENQAREER_PLATFORM_TRUDVSEM: 'on',
  OPENQAREER_PLATFORM_TRUDVSEM_MAX: '4000',
  OPENQAREER_PLATFORM_XING: 'on',
  OPENQAREER_PLATFORM_XING_MAX: '2000',
  OPENQAREER_POOL_COMPACT: 'count',
  OPENQAREER_POOL_COUNTS_READ: '1',
  OPENQAREER_POOL_REPACK: 'count',
  OPENQAREER_POOL_REWRITE_UNCHANGED: 'on',
  OPENQAREER_REREAD_SINCE: 'off',
  OPENQAREER_ROBOKASSA_HASH_ALGORITHM: 'SHA256',
  OPENQAREER_ROBOKASSA_MERCHANT_LOGIN: 'shop',
  OPENQAREER_ROBOKASSA_PASSWORD_1: 'abcdefgh',
  OPENQAREER_ROBOKASSA_PASSWORD_2: 'abcdefgh',
  OPENQAREER_ROBOKASSA_PAYMENT_METHOD: 'full_payment',
  OPENQAREER_ROBOKASSA_PAYMENT_METHODS: 'BankCard,SBP',
  OPENQAREER_ROBOKASSA_RECURRING_APPROVED: 'false',
  OPENQAREER_ROBOKASSA_TAX_SYSTEM: 'osn',
  OPENQAREER_ROBOKASSA_VAT: 'none',
  OPENQAREER_SMM_AUTOPOST: 'false',
  OPENQAREER_SMM_CHAT_ID: '42',
  OPENQAREER_SMM_ENABLED: 'true',
  OPENQAREER_SOURCE_QUEUE: 'off',
  OPENQAREER_STORE_PACK: 'dry',
  OPENQAREER_STALL_PROFILE: '1',
  OPENQAREER_TELEGRAM_BOT_TOKEN: '1:abc',
  OPENQAREER_TELEGRAM_OWNER_CHAT_ID: '42',
  OPENQAREER_TEXT_BULK: '25',
  OPENQAREER_ABSENT_CONFIRM_PER_TURN: '1',
  OPENQAREER_RESTORE_LIMIT: '200',
  OPENQAREER_OLD_LIST_CHECK: 'count',
  OPENQAREER_OLD_LIST_LIMIT: '1000',
  OPENQAREER_OLD_LIST_SHARE: '60',
  OPENQAREER_TEXT_CONFIRM_PER_TURN: '25',
  OPENQAREER_TEXT_FETCH_THREAD: 'on',
  OPENQAREER_TEXT_FILL: 'on',
  OPENQAREER_TEXT_FILL_PER_TICK: '4',
  OPENQAREER_VERTEX_CATALOG_SUMMARY_DAY_USD: '5',
  OPENQAREER_VERTEX_CREDIT_SINCE: '2026-11-04',
  OPENQAREER_VERTEX_CREDIT_UNTIL: '2026-11-09',
  OPENQAREER_VERTEX_CREDIT_USD: '250',
  OPENQAREER_VERTEX_DAY_USD: '80',
  OPENQAREER_VERTEX_LOCATION: 'global',
  OPENQAREER_VERTEX_MODEL: 'gemini',
  OPENQAREER_VERTEX_SERVICE_ACCOUNT_B64: B64,
  OPENQAREER_WAL_LIMIT_MB: '1536',
  OPENQAREER_YANDEX_CARDS: 'off',
  OPENQAREER_YANDEX_LISTS: 'count',
  OPENQAREER_YOUTUBE_API_KEY: 'yt-abc',
};

function envFile(): string {
  const file = join(mkdtempSync(join(tmpdir(), 'oq-env-')), 'openqareer.env');
  writeFileSync(file, 'OPENQAREER_AI_MODEL=gpt-5.6-luna\n');
  return file;
}

function run(input: string, file: string): string {
  return execFileSync('bash', [SCRIPT], {
    input,
    env: {
      ...process.env,
      OPENQAREER_ENV_FILE: file,
      OPENQAREER_ENV_OWNER: `${process.getuid?.()}:${process.getgid?.()}`,
    },
    encoding: 'utf8',
    stdio: ['pipe', 'pipe', 'pipe'],
  });
}

/** Строки списка ALLOWED_KEYS из самого скрипта. */
function scriptKeys(): string[] {
  const list = /readonly ALLOWED_KEYS=\(\n([\s\S]*?)\n\)/u.exec(readFileSync(SCRIPT, 'utf8'));
  return (list?.[1] ?? '').split('\n').map((line) => line.trim());
}

describe('openqareer-env-set: список разрешённых ключей', () => {
  it('по одному в строке, по алфавиту, и у каждого есть пример в этом тесте', () => {
    const keys = scriptKeys();
    expect(keys).toEqual([...keys].sort());
    expect(keys).toEqual(Object.keys(KEYS).sort());
  });

  it('принимает каждый разрешённый ключ', () => {
    const file = envFile();
    const output = run(
      Object.entries(KEYS)
        .map(([key, value]) => `${key}=${value}\n`)
        .join(''),
      file,
    );
    const written = readFileSync(file, 'utf8');
    for (const [key, value] of Object.entries(KEYS)) {
      expect(output).toContain(`${key} set\n`);
      expect(written).toContain(`${key}=${value}\n`);
    }
  });

  it.each([
    'OPENQAREER_UNKNOWN',
    'OPENQAREER_STALL',
    'XOPENQAREER_STALL_PROFILE',
    'OPENQAREER_ROBOKASSA_TEST_PASSWORD_1',
    'OPENQAREER_TEXT_FILL_PER',
    'PATH',
  ])('отказывает неизвестному ключу %s и файл не меняет', (key) => {
    const file = envFile();
    expect(() => run(`${key}=1\n`, file)).toThrow(/key not allowed/);
    expect(readFileSync(file, 'utf8')).toBe('OPENQAREER_AI_MODEL=gpt-5.6-luna\n');
  });

  it.each(['2', 'on', 'true', ''])('OPENQAREER_STALL_PROFILE не принимает %j', (value) => {
    expect(() => run(`OPENQAREER_STALL_PROFILE=${value}\n`, envFile())).toThrow(/unexpected shape/);
  });

  it('OPENQAREER_STALL_PROFILE выключается нулём', () => {
    const file = envFile();
    expect(run('OPENQAREER_STALL_PROFILE=0\n', file)).toContain('OPENQAREER_STALL_PROFILE set');
  });
});

describe('openqareer-env-set: минута профиля процессора (B878)', () => {
  it.each(['0', '1'])('принимает %s', (value) => {
    expect(run(`OPENQAREER_CPU_PROFILE=${value}\n`, envFile())).toContain(
      'OPENQAREER_CPU_PROFILE set',
    );
  });

  it.each(['2', 'on', 'true', '01', ''])('не принимает %j и файл не меняет', (value) => {
    const file = envFile();
    expect(() => run(`OPENQAREER_CPU_PROFILE=${value}\n`, file)).toThrow(/unexpected shape/u);
    expect(readFileSync(file, 'utf8')).toBe('OPENQAREER_AI_MODEL=gpt-5.6-luna\n');
  });
});

describe('openqareer-env-set: сжатие служебных хранилищ (B878)', () => {
  it.each(['off', 'dry', 'on', 'back'])('принимает %s', (value) => {
    expect(run(`OPENQAREER_STORE_PACK=${value}\n`, envFile())).toContain(
      'OPENQAREER_STORE_PACK set',
    );
  });

  it.each(['count', '1', 'ON', 'on ', ''])('не принимает %j и файл не меняет', (value) => {
    const file = envFile();
    expect(() => run(`OPENQAREER_STORE_PACK=${value}\n`, file)).toThrow(/unexpected shape/u);
    expect(readFileSync(file, 'utf8')).toBe('OPENQAREER_AI_MODEL=gpt-5.6-luna\n');
  });
});

describe('openqareer-env-set: молчащие отклики в архив (B942)', () => {
  it('принимает on и off', () => {
    for (const value of ['on', 'off']) {
      expect(run(`OPENQAREER_SILENT_ARCHIVE=${value}\n`, envFile())).toContain(
        'OPENQAREER_SILENT_ARCHIVE set',
      );
    }
  });

  it.each(['ON', 'true', '1', 'count', 'yes', ''])('не принимает %j и файл не меняет', (value) => {
    const file = envFile();
    expect(() => run(`OPENQAREER_SILENT_ARCHIVE=${value}\n`, file)).toThrow(/unexpected shape/u);
    expect(readFileSync(file, 'utf8')).toBe('OPENQAREER_AI_MODEL=gpt-5.6-luna\n');
  });
});

describe('openqareer-env-set: зарплаты GB, ES, FR (B921)', () => {
  it('принимает on и off', () => {
    for (const value of ['on', 'off']) {
      expect(run(`OPENQAREER_FOREIGN_SALARY=${value}\n`, envFile())).toContain(
        'OPENQAREER_FOREIGN_SALARY set',
      );
    }
  });
});

describe('openqareer-env-set: отбор карточек для поисковиков (B976)', () => {
  it('принимает on и off', () => {
    for (const value of ['on', 'off']) {
      expect(run(`OPENQAREER_SITEMAP_CARDS=${value}\n`, envFile())).toContain(
        'OPENQAREER_SITEMAP_CARDS set',
      );
    }
  });

  it.each(['ON', 'true', '0', 'count', ''])('не принимает %j и файл не меняет', (value) => {
    const file = envFile();
    expect(() => run(`OPENQAREER_SITEMAP_CARDS=${value}\n`, file)).toThrow(/unexpected shape/u);
    expect(readFileSync(file, 'utf8')).toBe('OPENQAREER_AI_MODEL=gpt-5.6-luna\n');
  });
});

describe('openqareer-env-set: карточки вакансий в IndexNow (B977)', () => {
  it('принимает on и off', () => {
    for (const value of ['on', 'off']) {
      expect(run(`OPENQAREER_INDEXNOW_CARDS=${value}\n`, envFile())).toContain(
        'OPENQAREER_INDEXNOW_CARDS set',
      );
    }
  });

  it.each(['ON', 'true', '1', 'yes', ''])('не принимает %j и файл не меняет', (value) => {
    const file = envFile();
    expect(() => run(`OPENQAREER_INDEXNOW_CARDS=${value}\n`, file)).toThrow(/unexpected shape/u);
    expect(readFileSync(file, 'utf8')).toBe('OPENQAREER_AI_MODEL=gpt-5.6-luna\n');
  });
});

describe('openqareer-env-set: запись формата работы hh (B954)', () => {
  it('принимает on и off', () => {
    for (const value of ['on', 'off']) {
      expect(run(`OPENQAREER_HH_WORK_FORMAT=${value}\n`, envFile())).toContain(
        'OPENQAREER_HH_WORK_FORMAT set',
      );
    }
  });

  it.each(['ON', 'true', '0', 'count', ''])('не принимает %j и файл не меняет', (value) => {
    const file = envFile();
    expect(() => run(`OPENQAREER_HH_WORK_FORMAT=${value}\n`, file)).toThrow(/unexpected shape/u);
    expect(readFileSync(file, 'utf8')).toBe('OPENQAREER_AI_MODEL=gpt-5.6-luna\n');
  });
});

describe.each([
  'OPENQAREER_CAREERPLUG_NEW_CARDS_PER_DAY',
  'OPENQAREER_JAZZHR_NEW_CARDS_PER_DAY',
  'OPENQAREER_PAYCOM_NEW_CARDS_PER_DAY',
  'OPENQAREER_EXPIRED_PURGE_PER_DAY',
  'OPENQAREER_EXPIRED_PURGE_TOTAL',
  'OPENQAREER_EXPIRED_PURGE_UNLINKED',
])('openqareer-env-set: суточная порция %s (B911)', (key) => {
  it.each(['0', '2000', '100000'])('принимает целое %s', (value) => {
    expect(run(`${key}=${value}\n`, envFile())).toContain(`${key} set`);
  });

  it.each(['-1', '1.5', '07', 'all', ''])('не принимает %j', (value) => {
    expect(() => run(`${key}=${value}\n`, envFile())).toThrow(/unexpected shape/u);
  });
});

describe('openqareer-env-set: граница чистки снятых (B878)', () => {
  const KEY = 'OPENQAREER_EXPIRED_PURGE_BEFORE';

  it('принимает дату', () => {
    expect(run(`${KEY}=2026-12-25\n`, envFile())).toContain(`${KEY} set`);
  });

  it.each(['', '25.12.2026', '2026-13-01', '2026-12-32', '2026-12-25T00:00', '0'])(
    'не принимает %j',
    (value) => {
      expect(() => run(`${KEY}=${value}\n`, envFile())).toThrow(/unexpected shape/u);
    },
  );
});

describe('openqareer-env-set: площадки мимо туннеля форм (B1011)', () => {
  const KEY = 'OPENQAREER_FORMS_TUNNEL_DISABLED';

  it.each([
    'all',
    '',
    'smartrecruiters',
    'greenhouse,ashby,lever,workable,smartrecruiters,paylocity,dayforce,manatal',
    'recruitee,teamtailor,pinpoint,bamboohr,breezy,jazzhr,zoho,personio',
  ])('принимает %j', (value) => {
    const file = envFile();
    expect(run(`${KEY}=${value}\n`, file)).toContain(`${KEY} set`);
    expect(readFileSync(file, 'utf8')).toContain(`${KEY}=${value}\n`);
  });

  it.each(['ALL', 'none', 'indeed', 'lever;jazzhr', 'lever,', 'lever, jazzhr', 'all,lever'])(
    'не принимает %j и файл не меняет',
    (value) => {
      const file = envFile();
      expect(() => run(`${KEY}=${value}\n`, file)).toThrow(/unexpected shape/u);
      expect(readFileSync(file, 'utf8')).toBe('OPENQAREER_AI_MODEL=gpt-5.6-luna\n');
    },
  );
});

describe('openqareer-env-set: имена площадок туннеля форм (B1011)', () => {
  it('совпадают со списком shared/formTunnelHosts.json', () => {
    const inScript = /readonly FORMS_PLATFORM='\(([a-z|]+)\)'/u.exec(readFileSync(SCRIPT, 'utf8'));
    const list = JSON.parse(
      readFileSync(join(import.meta.dirname, '../shared/formTunnelHosts.json'), 'utf8'),
    ) as { platforms: Record<string, unknown> };
    expect(inScript?.[1]?.split('|').sort()).toEqual(Object.keys(list.platforms).sort());
  });
});
