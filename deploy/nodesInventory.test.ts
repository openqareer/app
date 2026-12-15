import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const ANSIBLE = join(__dirname, 'ansible');
const inventory = readFileSync(join(ANSIBLE, 'inventory/nodes.yml'), 'utf8');

/** Имена узлов: ключи с отступом в 8 пробелов под `hosts:`. */
const hostNames = [...inventory.matchAll(/^ {8}([a-z0-9-]+):\s*$/gmu)].map((m) => m[1]);

describe('B860: список узлов — данные', () => {
  it('узлы названы <регион>-<номер>, без «первый/второй»', () => {
    expect(hostNames.length).toBeGreaterThanOrEqual(2);
    for (const name of hostNames) expect(name).toMatch(/^(de|ru)-[0-9]+$/u);
  });

  it('адреса в сети WireGuard и адреса узлов не повторяются', () => {
    const wg = [...inventory.matchAll(/wg_address:\s*(\S+)/gu)].map((m) => m[1]);
    const hosts = [...inventory.matchAll(/ansible_host:\s*(\S+)/gu)].map((m) => m[1]);
    expect(new Set(wg).size).toBe(wg.length);
    expect(new Set(hosts).size).toBe(hosts.length);
  });

  it('основной узел PostgreSQL ровно один', () => {
    expect(inventory.match(/pg_role:\s*primary/gu) ?? []).toHaveLength(1);
  });

  it('секретов в описании нет', () => {
    const everything = [
      inventory,
      readFileSync(join(ANSIBLE, 'group_vars/all.yml'), 'utf8'),
    ].join('\n');
    expect(everything).not.toMatch(/PRIVATE KEY|password:\s*\S+|token:\s*\S+/iu);
  });

  it('роли ru-узлов не требуют региона de', () => {
    const catalog = readFileSync(join(ANSIBLE, 'group_vars/all.yml'), 'utf8');
    const deOnly = [...catalog.matchAll(/^ {2}(\w+):.*regions: \[de\]/gmu)].map((m) => m[1]);
    expect(deOnly.sort()).toEqual(['collector', 'vacancies_api']);
    for (const block of inventory.split(/^ {8}(?=ru-\d+:)/mu).slice(1)) {
      const roles = /node_roles:\s*\[([^\]]*)\]/u.exec(block)?.[1] ?? '';
      for (const role of deOnly) expect(roles).not.toContain(role);
    }
  });
});
