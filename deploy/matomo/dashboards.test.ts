import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// PHP здесь не исполняется: проверяется согласованность скрипта панелей, плагина и compose.
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const script = read('./dashboards.php');
const plugin = read('./plugins/OqRobots/OqRobots.php');
const compose = read('./docker-compose.yml');

const used = [...script.matchAll(/\b(?:graph|table|requestsGraph)\('(\w+)'/g)].map((m) => m[1]);
const registered = [...plugin.matchAll(/^\s+'(\w+)' => '([^']+)',$/gm)];

describe('панель «Роботы»', () => {
  it('каждый из 8 виджетов зарегистрирован в плагине с русским заголовком', () => {
    expect(used).toHaveLength(8);
    expect(registered.map((m) => m[1]).sort()).toEqual([...used].sort());
    for (const [, , title] of registered) expect(title).toMatch(/[а-яё]/i);
  });

  it('uniqueId берётся из Matomo, а не придумывается: незнакомый id панель прячет', () => {
    expect(script).toContain('WidgetsList::getWidgetUniqueId(');
    expect(script).not.toContain("'oq_'");
  });

  it('список линий не дублируется в адресе: иначе Apache отвечает 414', () => {
    expect(script).not.toMatch(/'rows' =>/);
    expect(script).toContain('MAX_QUERY_BYTES');
  });

  it('плагин подключён в контейнер и переживает смену тома кода', () => {
    expect(compose).toContain('./plugins/OqRobots:/var/www/html/plugins/OqRobots:ro');
  });
});
