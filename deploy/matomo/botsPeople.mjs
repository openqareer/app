// B906 PR3: суммы открытий страниц людьми (без согласия и с ним, без идентификаторов) из сводок приложения
// `site_hits_summary`. Измерения не перемножаются: отдельная сумма по каждому. «Заходы», не «посетители».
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

export const CATEGORIES = {
  views: 'Люди: открытия страниц по разделам',
  sources: 'Люди: заходы по источникам',
  domains: 'Люди: заходы с других сайтов (домен)',
  utm: 'Люди: заходы по метке utm_source',
  countries: 'Люди: открытия по странам',
  devices: 'Люди: открытия по устройствам',
  dropped: 'Служебное',
};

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

/** Суммы по дням (день — по концу окна, МСК), события «категория → действие» со значением. */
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
    const dropped = Number(report.dropped) || 0;
    if (dropped > 0) sums.set(`dropped\u0000не учтено: потолок частоты сигналов`, (sums.get(`dropped\u0000не учтено: потолок частоты сигналов`) ?? 0) + dropped);
    days.set(day, sums);
  }
  return days;
}

export function hitEvents(sums) {
  if (!sums) return [];
  return [...sums.entries()]
    .map(([id, value]) => {
      const [dimension, action] = id.split('\u0000');
      return { category: CATEGORIES[dimension], action, name: '-', value };
    })
    .sort((a, b) => a.category.localeCompare(b.category, 'ru') || b.value - a.value || a.action.localeCompare(b.action, 'ru'));
}
