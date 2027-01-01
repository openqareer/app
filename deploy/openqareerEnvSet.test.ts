import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const SCRIPT = join(import.meta.dirname, 'openqareer-env-set');

function run(input: string, file: string): string {
  return execFileSync('bash', [SCRIPT], {
    input,
    env: {
      ...process.env,
      OPENQAREER_ENV_FILE: file,
      OPENQAREER_ENV_OWNER: `${process.getuid?.()}:${process.getgid?.()}`,
    },
    encoding: 'utf8',
  });
}

describe('openqareer-env-set: ключ Anthropic (28.10)', () => {
  it('ставит ключ, не печатает значение и повтором ничего не меняет', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'oq-env-')), 'openqareer.env');
    writeFileSync(file, 'OPENQAREER_AI_MODEL=gpt-5.6-luna\n');
    const key = 'sk-ant-api03-Abc_def-123';
    const first = run(`OPENQAREER_ANTHROPIC_API_KEY=${key}\n`, file);
    expect(first).toContain('OPENQAREER_ANTHROPIC_API_KEY set');
    expect(first).not.toContain(key);
    expect(readFileSync(file, 'utf8')).toContain(`OPENQAREER_ANTHROPIC_API_KEY=${key}`);
    expect(run(`OPENQAREER_ANTHROPIC_API_KEY=${key}\n`, file)).toContain('unchanged');
  });
});

describe('openqareer-env-set: ключ Search Console (04.11)', () => {
  it('принимает base64 со знаками + / = и не печатает значение', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'oq-env-')), 'openqareer.env');
    writeFileSync(file, 'OPENQAREER_AI_MODEL=gpt-5.6-luna\n');
    const value = `${'QUJD+/'.repeat(30)}==`;
    const first = run(`OPENQAREER_GSC_SERVICE_ACCOUNT_B64=${value}\n`, file);
    expect(first).toContain('OPENQAREER_GSC_SERVICE_ACCOUNT_B64 set');
    expect(first).not.toContain(value);
    expect(readFileSync(file, 'utf8')).toContain(`OPENQAREER_GSC_SERVICE_ACCOUNT_B64=${value}`);
  });
});

describe('openqareer-env-set: ворота кредита Vertex (04.11)', () => {
  it.each([
    ['OPENQAREER_VERTEX_CREDIT_USD', '250'],
    ['OPENQAREER_VERTEX_CREDIT_SINCE', '2026-11-04'],
    ['OPENQAREER_VERTEX_CREDIT_SINCE', '2026-11-04T12:30:00Z'],
    ['OPENQAREER_VERTEX_CREDIT_UNTIL', '2026-11-09'],
    ['OPENQAREER_VERTEX_DAY_USD', '80'],
    ['OPENQAREER_VERTEX_CATALOG_SUMMARY_DAY_USD', '5.5'],
  ])('ставит %s=%s', (key, value) => {
    const file = join(mkdtempSync(join(tmpdir(), 'oq-env-')), 'openqareer.env');
    writeFileSync(file, 'OPENQAREER_AI_MODEL=gpt-5.6-luna\n');
    expect(run(`${key}=${value}\n`, file)).toContain(`${key} set`);
    expect(readFileSync(file, 'utf8')).toContain(`${key}=${value}`);
  });

  it('прежний ключ дневного предела Gemini больше не разрешён', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'oq-env-')), 'openqareer.env');
    writeFileSync(file, 'OPENQAREER_AI_MODEL=gpt-5.6-luna\n');
    expect(() => run('OPENQAREER_BULK_GEMINI_DAY_USD=1\n', file)).toThrow();
  });
});

describe.each([
  ['нового кабинета B640 (B649)', 'OPENQAREER_CABINET_B640_USERNAMES'],
  ['английского интерфейса (B845)', 'OPENQAREER_ENGLISH_USERNAMES'],
  ['автооткликов (B922)', 'OPENQAREER_AUTO_APPLY_USERNAMES'],
])('openqareer-env-set: флаг %s', (_flag, KEY) => {
  const envFile = (): string => {
    const file = join(mkdtempSync(join(tmpdir(), 'oq-env-')), 'openqareer.env');
    writeFileSync(file, 'OPENQAREER_AI_MODEL=gpt-5.6-luna\n');
    return file;
  };

  it.each([['first.test'], ['first.test,second_test,Third-3'], ['*'], ['*,first.test']])(
    'ставит значение %s и не печатает его',
    (value) => {
      const file = envFile();
      const output = run(`${KEY}=${value}\n`, file);
      expect(output).toContain(`${KEY} set`);
      expect(output).not.toContain(`=${value}`);
      expect(readFileSync(file, 'utf8')).toContain(`${KEY}=${value}\n`);
      expect(run(`${KEY}=${value}\n`, file)).toContain('unchanged');
    },
  );

  it.each([
    ['пробел после запятой', 'first.test, second.test'],
    ['точка с запятой', 'first.test;second.test'],
    ['пустое значение', ''],
    ['звёздочка после имени', 'first.test,*'],
    ['две звёздочки', '*,*'],
    ['запятая после звёздочки', '*,'],
    ['маска', '*.test'],
    ['слишком короткое имя', 'ab'],
    ['запятая в конце', 'first.test,'],
    ['подстановка оболочки', '$(id)'],
  ])('отклоняет значение: %s', (_name, value) => {
    const file = envFile();
    expect(() => run(`${KEY}=${value}\n`, file)).toThrow(/unexpected shape/u);
    expect(readFileSync(file, 'utf8')).not.toContain(KEY);
  });

  it('заменяет прежний список, а не дописывает второй строкой', () => {
    const file = envFile();
    run(`${KEY}=first.test\n`, file);
    run(`${KEY}=*\n`, file);
    const lines = readFileSync(file, 'utf8')
      .split('\n')
      .filter((line) => line.startsWith(`${KEY}=`));
    expect(lines).toEqual([`${KEY}=*`]);
  });
});

describe('openqareer-env-set: ключ YouTube Data API (B668, 19.11)', () => {
  it('ставит ключ, не печатает значение и повтором ничего не меняет', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'oq-env-')), 'openqareer.env');
    writeFileSync(file, 'OPENQAREER_AI_MODEL=gpt-5.6-luna\n');
    const key = 'AIzaSyTest_key-0123456789abcdefghijklm';
    const first = run(`OPENQAREER_YOUTUBE_API_KEY=${key}\n`, file);
    expect(first).toContain('OPENQAREER_YOUTUBE_API_KEY set');
    expect(first).not.toContain(key);
    expect(readFileSync(file, 'utf8')).toContain(`OPENQAREER_YOUTUBE_API_KEY=${key}`);
    expect(run(`OPENQAREER_YOUTUBE_API_KEY=${key}\n`, file)).toContain('unchanged');
  });
});

describe('openqareer-env-set: B752', () => {
  it('включает и выключает разбиение кластеров', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'env-set-')), 'openqareer.env');
    writeFileSync(file, '');
    expect(run('CLUSTER_SPLIT_ENABLED=true\n', file)).toContain('CLUSTER_SPLIT_ENABLED set');
    run('CLUSTER_SPLIT_ENABLED=false\n', file);
    expect(readFileSync(file, 'utf8')).toBe('CLUSTER_SPLIT_ENABLED=false\n');
  });

  it('ставит лимит памяти разбиения', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'env-set-')), 'openqareer.env');
    writeFileSync(file, '');
    expect(run('CLUSTER_SPLIT_RSS_LIMIT_BYTES=3758096384\n', file)).toContain(
      'CLUSTER_SPLIT_RSS_LIMIT_BYTES set',
    );
    expect(readFileSync(file, 'utf8')).toBe('CLUSTER_SPLIT_RSS_LIMIT_BYTES=3758096384\n');
  });

  it.each(['60000', '99999', '299999', '300000'])('принимает паузу разбиения %s мс', (value) => {
    const file = join(mkdtempSync(join(tmpdir(), 'env-set-')), 'openqareer.env');
    writeFileSync(file, '');
    run(`CLUSTER_SPLIT_RESUME_MS=${value}\n`, file);
    expect(readFileSync(file, 'utf8')).toBe(`CLUSTER_SPLIT_RESUME_MS=${value}\n`);
  });

  it.each(['59999', '300001', '0', '60s', ''])('отвергает паузу разбиения «%s»', (value) => {
    const file = join(mkdtempSync(join(tmpdir(), 'env-set-')), 'openqareer.env');
    writeFileSync(file, '');
    expect(() => run(`CLUSTER_SPLIT_RESUME_MS=${value}\n`, file)).toThrow();
    expect(readFileSync(file, 'utf8')).toBe('');
  });
});

describe('openqareer-env-set: агент разбора ссылок (B817)', () => {
  const setup = () => {
    const file = join(mkdtempSync(join(tmpdir(), 'env-set-')), 'openqareer.env');
    writeFileSync(file, '');
    return file;
  };

  it.each([
    ['OPENQAREER_LINK_REVIEW_AGENT_ON', '1'],
    ['OPENQAREER_LINK_REVIEW_AGENT_ON', '0'],
    ['OPENQAREER_LINK_REVIEW_DAILY_CALLS', '1'],
    ['OPENQAREER_LINK_REVIEW_DAILY_CALLS', '200'],
    ['OPENQAREER_LINK_REVIEW_DAILY_CALLS', '1000'],
    ['OPENQAREER_LINK_REVIEW_DAILY_USD', '0.5'],
    ['OPENQAREER_LINK_REVIEW_DAILY_USD', '5'],
    ['OPENQAREER_LINK_REVIEW_DAILY_USD', '99.99'],
    ['OPENQAREER_LINK_REVIEW_DAILY_USD', '100'],
  ])('принимает %s=%s', (key, value) => {
    const file = setup();
    expect(run(`${key}=${value}\n`, file)).toContain(`${key} set`);
    expect(readFileSync(file, 'utf8')).toBe(`${key}=${value}\n`);
  });

  it.each([
    ['OPENQAREER_LINK_REVIEW_AGENT_ON', 'true'],
    ['OPENQAREER_LINK_REVIEW_AGENT_ON', '2'],
    ['OPENQAREER_LINK_REVIEW_AGENT_ON', '11'],
    ['OPENQAREER_LINK_REVIEW_DAILY_CALLS', '0'],
    ['OPENQAREER_LINK_REVIEW_DAILY_CALLS', '1001'],
    ['OPENQAREER_LINK_REVIEW_DAILY_CALLS', '10.5'],
    ['OPENQAREER_LINK_REVIEW_DAILY_CALLS', '-5'],
    ['OPENQAREER_LINK_REVIEW_DAILY_USD', '0'],
    ['OPENQAREER_LINK_REVIEW_DAILY_USD', '0.0'],
    ['OPENQAREER_LINK_REVIEW_DAILY_USD', '100.5'],
    ['OPENQAREER_LINK_REVIEW_DAILY_USD', '101'],
    ['OPENQAREER_LINK_REVIEW_DAILY_USD', '-1'],
    ['OPENQAREER_LINK_REVIEW_DAILY_USD', '1,5'],
    ['OPENQAREER_LINK_REVIEW_DAILY_USD', 'abc'],
  ])('отклоняет %s=%s и не пишет в файл', (key, value) => {
    const file = setup();
    expect(() => run(`${key}=${value}\n`, file)).toThrow();
    expect(readFileSync(file, 'utf8')).toBe('');
  });
});

describe('openqareer-env-set: ключи Робокассы (B875)', () => {
  const file = () => {
    const path = join(mkdtempSync(join(tmpdir(), 'oq-env-')), 'openqareer.env');
    writeFileSync(path, 'OPENQAREER_AI_MODEL=gpt-5.6-luna\n');
    return path;
  };

  it.each([
    ['MERCHANT_LOGIN', 'openqareer'],
    ['PASSWORD_1', 'Abcdef1234567890'],
    ['PASSWORD_2', 'Zyxwvu0987654321'],
    ['HASH_ALGORITHM', 'SHA256'],
    ['VAT', 'none'],
    ['PAYMENT_METHOD', 'full_payment'],
    ['TAX_SYSTEM', 'usn_income'],
    ['PAYMENT_METHODS', 'BankCard,SBP,SberPay,TinkoffPay'],
    ['RECURRING_APPROVED', 'false'],
  ])('ставит %s и не печатает значение', (name, value) => {
    const path = file();
    const key = `OPENQAREER_ROBOKASSA_${name}`;
    expect(run(`${key}=${value}\n`, path)).not.toContain(`=${value}`);
    expect(readFileSync(path, 'utf8')).toContain(`${key}=${value}\n`);
  });

  it.each([
    ['TEST_MODE', 'true'],
    ['TEST_PASSWORD_1', 'Abcdef1234567890'],
    ['TEST_PASSWORD_2', 'Abcdef1234567890'],
    ['PASSWORD_1', 'short'],
    ['PASSWORD_2', 'has space inside'],
    ['HASH_ALGORITHM', 'sha256'],
    ['VAT', 'nds'],
    ['PAYMENT_METHODS', 'BankCard,'],
    ['RECURRING_APPROVED', 'yes'],
  ])('отвергает %s=%s', (name, value) => {
    const path = file();
    expect(() => run(`OPENQAREER_ROBOKASSA_${name}=${value}\n`, path)).toThrow();
    expect(readFileSync(path, 'utf8')).not.toContain('ROBOKASSA');
  });
});

describe('openqareer-env-set: чистка снятых вакансий (B878)', () => {
  it('принимает только off, dry и on', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'oq-env-')), 'openqareer.env');
    writeFileSync(file, '');
    for (const value of ['off', 'dry', 'on']) {
      expect(run(`OPENQAREER_EXPIRED_PURGE=${value}\n`, file)).toContain('set');
    }
    expect(() => run('OPENQAREER_EXPIRED_PURGE=yes\n', file)).toThrow(/unexpected shape/u);
  });

  it.each(['OPENQAREER_YANDEX_CARDS', 'OPENQAREER_YANDEX_LISTS'])(
    'переключатель Яндекса %s принимает off, count и on (B912)',
    (key) => {
      const file = join(mkdtempSync(join(tmpdir(), 'oq-env-')), 'openqareer.env');
      writeFileSync(file, '');
      for (const value of ['off', 'count', 'on']) {
        expect(run(`${key}=${value}\n`, file)).toContain('set');
      }
      expect(() => run(`${key}=yes\n`, file)).toThrow(/unexpected shape/u);
    },
  );
});

describe('openqareer-env-set: закрытие карточек без живых вакансий (B891)', () => {
  it('принимает только on и off', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'oq-env-')), 'openqareer.env');
    writeFileSync(file, '');
    for (const value of ['off', 'on']) {
      expect(run(`OPENQAREER_CLOSE_DEAD_CARDS=${value}\n`, file)).toContain('set');
    }
    expect(() => run('OPENQAREER_CLOSE_DEAD_CARDS=count\n', file)).toThrow(/unexpected shape/u);
  });
});

describe('openqareer-env-set: дозаполнение текстов (B891)', () => {
  const fresh = () => {
    const file = join(mkdtempSync(join(tmpdir(), 'oq-env-')), 'openqareer.env');
    writeFileSync(file, '');
    return file;
  };
  it.each([
    'OPENQAREER_TEXT_FILL',
    'OPENQAREER_TEXT_FETCH_THREAD',
    'OPENQAREER_BOARD_FETCH_THREAD',
    'OPENQAREER_POOL_REWRITE_UNCHANGED',
    'OPENQAREER_COLLECTOR_BUFFER',
  ])('флаг %s принимает только on и off', (key) => {
    const file = fresh();
    for (const value of ['on', 'off']) {
      expect(run(`${key}=${value}\n`, file)).toContain('set');
    }
    for (const value of ['1', 'true', 'ON', '']) {
      expect(() => run(`${key}=${value}\n`, file)).toThrow(/unexpected shape/u);
    }
  });
  it('размер пачки Oracle — 2–50, выключается 0 или off', () => {
    const file = fresh();
    for (const value of ['2', '10', '50', '0', 'off']) {
      expect(run(`OPENQAREER_TEXT_BULK=${value}\n`, file)).toContain('set');
    }
    for (const value of ['1', '51', '100', '05', 'on', '-2', '']) {
      expect(() => run(`OPENQAREER_TEXT_BULK=${value}\n`, file)).toThrow(/unexpected shape/u);
    }
  });
  it('проверки пропавших Oracle за ход: 0–50', () => {
    const file = fresh();
    for (const value of ['0', '1', '10', '25', '50']) {
      expect(run(`OPENQAREER_TEXT_CONFIRM_PER_TURN=${value}\n`, file)).toContain('set');
    }
    for (const value of ['51', '100', '05', 'off', '-1', '']) {
      expect(() => run(`OPENQAREER_TEXT_CONFIRM_PER_TURN=${value}\n`, file)).toThrow(
        /unexpected shape/u,
      );
    }
  });
  it('момент разового перечитывания — полное время UTC или off', () => {
    const file = fresh();
    for (const value of ['2026-12-22T17:00:00Z', 'off']) {
      expect(run(`OPENQAREER_REREAD_SINCE=${value}\n`, file)).toContain('set');
    }
    for (const value of ['on', '2026-12-22', '2026-13-01T00:00:00Z', '2026-12-22T17:00:00', '']) {
      expect(() => run(`OPENQAREER_REREAD_SINCE=${value}\n`, file)).toThrow(/unexpected shape/u);
    }
  });
  it('общая очередь опроса — on или off', () => {
    const file = fresh();
    for (const value of ['on', 'off']) {
      expect(run(`OPENQAREER_SOURCE_QUEUE=${value}\n`, file)).toContain('set');
    }
    for (const value of ['1', 'true', 'ON', '']) {
      expect(() => run(`OPENQAREER_SOURCE_QUEUE=${value}\n`, file)).toThrow(/unexpected shape/u);
    }
  });
  it('число досок за такт — целое от 1 до 16', () => {
    const file = fresh();
    for (const value of ['1', '5', '9', '10', '16']) {
      expect(run(`OPENQAREER_TEXT_FILL_PER_TICK=${value}\n`, file)).toContain('set');
    }
    for (const value of ['0', '17', '99', '-1', '5.5', 'x', '05', '']) {
      expect(() => run(`OPENQAREER_TEXT_FILL_PER_TICK=${value}\n`, file)).toThrow(
        /unexpected shape/u,
      );
    }
  });
});

describe('openqareer-env-set: пережатие и перепроверка (B878)', () => {
  it('перенос строк подбора принимает off, on и back', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'oq-env-')), 'openqareer.env');
    writeFileSync(file, '');
    for (const value of ['off', 'on', 'back']) {
      expect(run(`OPENQAREER_MATCH_ROW_MOVE=${value}\n`, file)).toContain('set');
    }
    expect(() => run('OPENQAREER_MATCH_ROW_MOVE=count\n', file)).toThrow(/unexpected shape/u);
  });

  it('узкая таблица подбора принимает только on и off (B702)', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'oq-env-')), 'openqareer.env');
    writeFileSync(file, '');
    for (const value of ['on', 'off']) {
      expect(run(`OPENQAREER_MATCH_LEAD=${value}\n`, file)).toContain('set');
    }
    expect(() => run('OPENQAREER_MATCH_LEAD=back\n', file)).toThrow(/unexpected shape/u);
  });

  it('источники чужих сайтов принимают off, count, on и back (B907)', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'oq-env-')), 'openqareer.env');
    writeFileSync(file, '');
    for (const value of ['off', 'count', 'on', 'back']) {
      expect(run(`OPENQAREER_FOREIGN_SOURCES=${value}\n`, file)).toContain('set');
    }
    expect(() => run('OPENQAREER_FOREIGN_SOURCES=yes\n', file)).toThrow(/unexpected shape/u);
  });

  it('предел WAL — 0 или 1000–1800 МБ', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'oq-env-')), 'openqareer.env');
    writeFileSync(file, '');
    for (const value of ['0', '1000', '1536', '1799', '1800']) {
      expect(run(`OPENQAREER_WAL_LIMIT_MB=${value}\n`, file)).toContain('set');
    }
    for (const value of ['1', '512', '1801', '1900', '2000', '10000', '-1', 'off']) {
      expect(() => run(`OPENQAREER_WAL_LIMIT_MB=${value}\n`, file)).toThrow(/unexpected shape/u);
    }
  });

  it('принимают off, count и on', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'oq-env-')), 'openqareer.env');
    writeFileSync(file, '');
    for (const key of [
      'OPENQAREER_POOL_COMPACT',
      'OPENQAREER_POOL_REPACK',
      'OPENQAREER_HEAD_RECHECK',
      'OPENQAREER_CATALOG_ADDRESS_FILL',
      'OPENQAREER_COMPANY_SOURCES',
      'OPENQAREER_BOARD_LINKS',
    ]) {
      for (const value of ['off', 'count', 'on']) {
        expect(run(`${key}=${value}\n`, file)).toContain('set');
      }
      expect(() => run(`${key}=yes\n`, file)).toThrow(/unexpected shape/u);
    }
  });

  it('переходы с поглощённых карточек принимают off, count, on и back (B959)', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'oq-env-')), 'openqareer.env');
    writeFileSync(file, '');
    for (const value of ['off', 'count', 'on', 'back']) {
      expect(run(`OPENQAREER_ABSORB_REDIRECTS=${value}\n`, file)).toContain('set');
    }
    expect(() => run('OPENQAREER_ABSORB_REDIRECTS=yes\n', file)).toThrow(/unexpected shape/u);
  });

  it('проба склейки карточек принимает off, count, on и back (B910)', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'oq-env-')), 'openqareer.env');
    writeFileSync(file, '');
    for (const value of ['off', 'count', 'on', 'back']) {
      expect(run(`OPENQAREER_CARD_MERGE=${value}\n`, file)).toContain('set');
    }
    expect(() => run('OPENQAREER_CARD_MERGE=yes\n', file)).toThrow(/unexpected shape/u);
  });

  it('раздел каждого города принимает число карточек и остановку (B978)', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'oq-env-')), 'openqareer.env');
    writeFileSync(file, '');
    for (const value of ['off', 'fill:50000', 'fill', 'on', 'stop', 'drop']) {
      expect(run(`OPENQAREER_CITY_SECTIONS=${value}\n`, file)).toContain('set');
    }
    for (const value of ['yes', 'fill:', 'fill:0', 'fill:1e5', 'on:50000'])
      expect(() => run(`OPENQAREER_CITY_SECTIONS=${value}\n`, file)).toThrow(/unexpected shape/u);
  });

  it('уборка повторов Oracle принимает ещё и один узел (B973)', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'oq-env-')), 'openqareer.env');
    writeFileSync(file, '');
    for (const value of ['off', 'count', 'on', 'on:eijc-fa-em2-oraclecloud-com', 'back']) {
      expect(run(`OPENQAREER_ORACLE_TWIN_ROWS=${value}\n`, file)).toContain('set');
    }
    for (const value of ['yes', 'on:', 'on:evil;rm', 'count:eijc-fa-em2-oraclecloud-com'])
      expect(() => run(`OPENQAREER_ORACLE_TWIN_ROWS=${value}\n`, file)).toThrow(
        /unexpected shape/u,
      );
  });
});

describe('openqareer-env-set: долгие чтения главной (B1000)', () => {
  const emptyFile = (): string => {
    const file = join(mkdtempSync(join(tmpdir(), 'oq-env-')), 'openqareer.env');
    writeFileSync(file, '');
    return file;
  };

  it.each([
    ['OPENQAREER_LANDING_WINDOWS', ['on', 'off'], ['ON', '0', 'count', '']],
    ['OPENQAREER_SITEMAP_WINDOWS', ['on', 'off'], ['ON', '0', 'count', '']],
    ['OPENQAREER_POOL_COUNTS_READ', ['0', '1'], ['on', '2', '01', '']],
  ])('%s принимает только свои значения', (key, accepted, refused) => {
    const file = emptyFile();
    for (const value of accepted) {
      expect(run(`${key}=${value}\n`, file)).toContain(`${key} set`);
      expect(readFileSync(file, 'utf8')).toBe(`${key}=${value}\n`);
    }
    const before = readFileSync(file, 'utf8');
    for (const value of refused) {
      expect(() => run(`${key}=${value}\n`, file)).toThrow(/unexpected shape/u);
    }
    expect(readFileSync(file, 'utf8')).toBe(before);
  });
});

describe('openqareer-env-set: старые вакансии с неполных досок (B886)', () => {
  const emptyFile = (): string => {
    const file = join(mkdtempSync(join(tmpdir(), 'oq-env-')), 'openqareer.env');
    writeFileSync(file, '');
    return file;
  };

  it('принимает площадки через запятую, off и порцию числом', () => {
    for (const value of ['off', 'helixjobs', 'helixjobs,inhire,careerplug']) {
      expect(run(`OPENQAREER_ATS_OPEN_AGE=${value}\n`, emptyFile())).toContain(
        'OPENQAREER_ATS_OPEN_AGE set',
      );
    }
    expect(run('OPENQAREER_ATS_OPEN_AGE_PORTION=25000\n', emptyFile())).toContain('set');
    expect(run('OPENQAREER_ATS_ABSENCE_REMOVAL=hrmos,jobappnetwork\n', emptyFile())).toContain(
      'set',
    );
  });

  it.each(['', 'Helixjobs', 'a b', 'inhire,', '*'])('не принимает список %j', (value) => {
    expect(() => run(`OPENQAREER_ATS_OPEN_AGE=${value}\n`, emptyFile())).toThrow(
      /unexpected shape/u,
    );
  });
});

describe('openqareer-env-set: удаление опустевших карточек (B911)', () => {
  it('принимает только on и off', () => {
    const file = join(mkdtempSync(join(tmpdir(), 'oq-env-')), 'openqareer.env');
    writeFileSync(file, '');
    for (const value of ['off', 'on']) {
      expect(run(`OPENQAREER_EMPTIED_CARDS=${value}\n`, file)).toContain('set');
    }
    expect(() => run('OPENQAREER_EMPTIED_CARDS=count\n', file)).toThrow(/unexpected shape/u);
  });
});
