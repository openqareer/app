import { expect, test, type Page } from '../fixtures/test';
import { messages as de } from '../../shared/i18n/catalogs/de';
import { messages as en } from '../../shared/i18n/catalogs/en';
import { messages as es } from '../../shared/i18n/catalogs/es';
import { messages as fr } from '../../shared/i18n/catalogs/fr';
import { messages as ptBR } from '../../shared/i18n/catalogs/pt-BR';

const CATALOGS = { en, de, es, fr, 'pt-BR': ptBR } as const;
type CheckedLanguage = keyof typeof CATALOGS;

/**
 * Язык прохода. Обычно английский; проекты `*-de` гоняют те же экраны по-немецки:
 * немецкие подписи длиннее и первыми упираются в ширину. Остальные языки кабинета
 * включает `E2E_CABINET_LANGUAGES=all`.
 */
export function cabinetLanguage(): CheckedLanguage {
  const language = test.info().project.metadata?.language;
  return typeof language === 'string' && language in CATALOGS
    ? (language as CheckedLanguage)
    : 'en';
}

/**
 * Подпись кабинета на языке прохода по её русскому тексту. У подписи с подстановкой
 * берётся начало до неё: `getByRole` ищет по части имени.
 */
export function uiLabel(russian: string): string {
  const message = (CATALOGS[cabinetLanguage()] as Record<string, unknown>)[russian];
  const start: unknown = Array.isArray(message) ? message[0] : undefined;
  if (typeof start !== 'string') throw new Error(`Нет подписи в словаре: ${russian}`);
  return start.trim();
}

const CYRILLIC = /[а-яё]/iu;

/** Должности, компании и темы из общих моков: данные человека, а не интерфейс. */
const DATA: Readonly<Record<string, string>> = {
  // Места переводит сам кабинет, а исход доставки он читает из записанного ответа площадки.
  Москва: 'Москва',
  'Удалённо из РФ': 'Удалённо из РФ',
  'Удалённо из любой страны': 'Удалённо из любой страны',
  Русский: 'Русский',
  Английский: 'Английский',
  'Не доставлено: нужен вход в hh.ru': 'Не доставлено: sign in to hh.ru',
  'Руководитель проектов внедрения': 'Implementation lead',
  'Операционный директор': 'Chief Operating Officer',
  'Руководитель проектного офиса': 'Head of PMO',
  'Руководитель платформы': 'Head of Platform',
  'Северный Терминал': 'North Terminal',
  'Сфера Софт': 'Sfera Soft',
  'Карта Технологии': 'Karta Technologies',
  'о запуске учётной системы': 'Launching an ERP system',
  'Управление продуктом': 'Product',
  'Продакт-менеджер': 'Product manager',
  'Планирование релизов': 'Release planning',
  'Работа с заказчиком': 'Client work',
  'Исследования пользователей': 'User research',
  'A/B-тесты': 'A/B testing',
  // Подписи сервера, которые моки пишут по макету: в продукте они приходят переведёнными.
  'Команда 40 человек': 'Team of 40 people',
  'Команда 9 человек': 'Team of 9 people',
  'План на первые 90 дней': 'Your first 90 days',
  'Запись результата в профиль': 'A result to add to your profile',
  'Подборка новых вакансий по ролям': 'New jobs for your roles',
  'Следующий шаг по откликам': 'Next step for your applications',
  'Резюме и письма': 'Resumes and cover letters',
  'Отправленные отклики': 'Applications you sent',
  'Личные данные': 'Personal details',
  Расхождения: 'Mismatches',
  '«Норд Строй» · результаты': 'Nord Stroy · results',
  'Языки · английский': 'Languages · English',
  'B1, средний': 'B1, intermediate',
  '240 000 ₽ в месяц': '₽240,000 a month',
  '6 находок, 4 стоит убрать': '6 results, 4 to remove',
  '2 находки, ничего рискового': '2 results, nothing risky',
};

function catalogTexts(): Record<string, string> {
  const plain = Object.entries(CATALOGS[cabinetLanguage()] as Record<string, unknown>).flatMap(
    ([key, value]) =>
      Array.isArray(value) && value.length === 1 && typeof value[0] === 'string'
        ? [[key, value[0]] as const]
        : [],
  );
  return { ...Object.fromEntries(plain), ...DATA };
}

/**
 * B845: кабинет на английском поверх общих моков. Ответы сервера лишаются кириллицы: подпись
 * из словаря приходит переведённой, данные человека — латиницей. Русская буква, которая после
 * этого осталась на экране, — непереведённый текст интерфейса.
 */
export async function speakEnglish(page: Page): Promise<void> {
  await page.addInitScript(
    ({ texts, language }) => {
      const latin = 'a b v g d e zh z i y k l m n o p r s t u f kh ts ch sh shch  y  e yu ya'.split(
        ' ',
      );
      const letter = (char: string) => {
        const lower = char.toLowerCase();
        const out = lower === 'ё' ? 'e' : (latin[lower.charCodeAt(0) - 1072] ?? char);
        return lower === char ? out : out.charAt(0).toUpperCase() + out.slice(1);
      };
      const translated = (value: unknown): unknown => {
        if (typeof value === 'string')
          return texts[value] ?? value.replace(/[а-яё]/giu, (char) => letter(char));
        if (Array.isArray(value)) return value.map(translated);
        if (!value || typeof value !== 'object') return value;
        const entries = Object.entries(value).map(([key, item]) => [key, translated(item)]);
        const copy = Object.fromEntries(entries) as Record<string, unknown>;
        return 'username' in copy ? { ...copy, interfaceLanguage: language } : copy;
      };
      const original = window.fetch.bind(window);
      window.fetch = async (...args) => {
        const response = await original(...args);
        if (!response.headers.get('content-type')?.includes('json')) return response;
        const body: unknown = await response.json();
        return new Response(JSON.stringify(translated(body)), {
          status: response.status,
          headers: response.headers,
        });
      };
    },
    { texts: catalogTexts(), language: cabinetLanguage() },
  );
}

/** Экран раздела без русского текста, обрезанных надписей и прокрутки вбок. */
export async function expectEnglish(
  page: Page,
  root: string,
  /** Язык в списке языков назван на нём самом. */
  ownNames: readonly string[] = [],
): Promise<void> {
  const screen = await readScreen(page, root);
  const lines = screen.text.split('\n').filter((line) => !ownNames.includes(line.trim()));
  expect(lines.join('\n')).not.toMatch(CYRILLIC);
  expect(screen.labels).not.toMatch(CYRILLIC);
  expect(screen.clipped).toEqual([]);
  expect(screen.overflow).toBeLessThanOrEqual(0);
}

/** Видимый текст, подписи для чтения с экрана, обрезанные надписи и прокрутка вбок. */
export async function readScreen(page: Page, root: string) {
  const { width, ...screen } = await page.locator(root).evaluate((element) => {
    const all = [element as HTMLElement, ...element.querySelectorAll<HTMLElement>('*')].filter(
      (item) => item.getClientRects().length > 0,
    );
    return {
      text: (element as HTMLElement).innerText,
      labels: all
        .flatMap((item) => [
          ...['aria-label', 'title', 'placeholder'].map((name) => item.getAttribute(name) ?? ''),
          // Слова из CSS (`content`) в innerText не попадают.
          ...['::before', '::after'].map((part) => getComputedStyle(item, part).content),
        ])
        .filter(Boolean)
        .join('\n'),
      clipped: all
        .filter((item) => item.childElementCount === 0 && !item.closest('.vh'))
        // Заголовок только для чтения с экрана сжат до точки: обрезать в нём нечего.
        .filter((item) => item.clientWidth > 1)
        .filter(
          (item) =>
            getComputedStyle(item).overflowX !== 'visible' &&
            item.scrollWidth > item.clientWidth + 1 &&
            item.matches('h1, h2, h3, b, span, a, button, p, label'),
        )
        .map((item) => item.innerText)
        // Длинная ссылка из профиля — данные человека, строка сокращает её многоточием.
        .filter((text) => !/^https?:\/\//u.test(text)),
      width: document.documentElement.scrollWidth,
    };
  });
  // Телефон растягивает `innerWidth` под широкое содержимое: сверяем с заданным окном.
  return { ...screen, overflow: width - page.viewportSize()!.width };
}
