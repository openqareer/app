// B906 PR3: суммы открытий страниц браузерами (без идентификаторов) из сводок приложения `site_hits_summary`.
// Это не число людей: роботы с заголовками браузера считаются здесь же (22.12 их было большинство).
// Измерения не перемножаются: отдельная сумма по каждому. «Заходы», не «посетители».
import { mskDay } from './botsToMatomo.mjs';

export const HITS_EVENT = 'site_hits_summary';

const SECTION = {
  home: 'Главная', blog: 'Блог', guides: 'Гайды', tools: 'Инструменты', vacancies_list: 'Списки вакансий',
  vacancy_card: 'Карточки вакансий', salaries: 'Зарплаты', faq_support: 'Вопросы и поддержка', legal: 'Правовые документы', other: 'Прочее',
};
const SOURCE = {
  direct: 'Прямые', google: 'Google', yandex: 'Яндекс', search_other: 'Другие поисковики', ai_chatgpt: 'ChatGPT', ai_claude: 'Claude',
  ai_perplexity: 'Perplexity', ai_other: 'Другие ИИ', social: 'Соцсети', site_other: 'Другие сайты',
};
const DEVICE = { phone: 'Телефон', tablet: 'Планшет', desktop: 'Компьютер' };

const PREFIX = 'Браузеры (люди и скрытые роботы): ';
export const CATEGORIES = {
  views: `${PREFIX}открытия страниц по разделам`,
  sources: `${PREFIX}заходы по источникам`,
  domains: `${PREFIX}заходы с других сайтов (домен)`,
  utm: `${PREFIX}заходы по метке utm_source`,
  countries: `${PREFIX}открытия по странам`,
  devices: `${PREFIX}открытия по устройствам`,
  undetermined: `${PREFIX}открытия без признаков браузера (не определено)`,
};
/** Заходы с известным источником (без прямых): ближе всего к настоящим людям. */
export const REFERRALS_CATEGORY = 'Переходы из поиска, ИИ, соцсетей и других сайтов';
/** Меньше стольких заходов (открытий) за день у домена или страны — в «прочие», чтобы редкое не опознавалось. */
export const MIN_BUCKET = 3;
const OTHER_LABEL = { domains: 'Прочие сайты', countries: 'Прочие страны' };

const regionNames = (() => {
  try {
    return new Intl.DisplayNames(['ru'], { type: 'region' });
  } catch {
    return null;
  }
})();
const countryLabel = (code) => {
  if (code === 'unknown') return 'Страна не определена';
  try {
    return regionNames?.of(code) ?? code;
  } catch {
    return code;
  }
};

export function parseHitLines(text) {
  const reports = [];
  for (const line of text.split('\n')) {
    if (!line.includes(HITS_EVENT)) continue;
    try {
      const value = JSON.parse(line);
      if (value?.event === HITS_EVENT && Date.parse(value.at)) reports.push(value);
    } catch {
      // не JSON
    }
  }
  return reports;
}

const labelOf = { views: (k) => SECTION[k], sources: (k) => SOURCE[k], domains: (k) => (k === 'other' ? 'Прочие сайты' : k), utm: (k) => k, countries: countryLabel, devices: (k) => DEVICE[k] };

/** Суммы по дням (день — по концу окна, МСК): измерение → действие → число. Редкие домены и страны сливаются. */
export function aggregateHits(reports) {
  const days = new Map();
  for (const report of reports) {
    const day = mskDay(Date.parse(report.at) - 1);
    const sums = days.get(day) ?? new Map();
    for (const [dimension, label] of Object.entries(labelOf)) {
      for (const [key, count] of Object.entries(report[dimension] ?? {})) {
        const action = label(key);
        if (!action || !Number.isFinite(count) || count <= 0) continue;
        const id = `${dimension}\u0000${action}`;
        sums.set(id, (sums.get(id) ?? 0) + count);
      }
    }
    const undetermined = Number(report.undetermined) || 0;
    if (undetermined > 0) {
      const id = 'undetermined\u0000Открытия без Sec-Fetch (старые браузеры, прокси)';
      sums.set(id, (sums.get(id) ?? 0) + undetermined);
    }
    days.set(day, sums);
  }
  for (const [day, sums] of days) days.set(day, mergeRare(sums));
  return days;
}

function mergeRare(sums) {
  const merged = new Map();
  for (const [id, value] of sums) {
    const [dimension, action] = id.split('\u0000');
    const other = OTHER_LABEL[dimension];
    const target = other && value < MIN_BUCKET && action !== other && action !== 'Страна не определена' ? `${dimension}\u0000${other}` : id;
    merged.set(target, (merged.get(target) ?? 0) + value);
  }
  return merged;
}

export function hitEvents(sums) {
  if (!sums) return [];
  const events = [...sums.entries()].map(([id, value]) => {
    const [dimension, action] = id.split('\u0000');
    return { category: CATEGORIES[dimension], action, name: '-', value };
  });
  const referrals = events
    .filter((e) => e.category === CATEGORIES.sources && e.action !== SOURCE.direct)
    .map((e) => ({ ...e, category: REFERRALS_CATEGORY }));
  return [...events, ...referrals]
    .sort((a, b) => a.category.localeCompare(b.category, 'ru') || b.value - a.value || a.action.localeCompare(b.action, 'ru'));
}
