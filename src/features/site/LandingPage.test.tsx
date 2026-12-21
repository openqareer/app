import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '../coach/coachApi';
import {
  LANDING_STATS_SNAPSHOT,
  applyLandingStats,
  landingTokenStats,
  type LandingStats,
} from '../../../shared/landingStats';
import { LandingPage } from './LandingPage';
import { HOME_TIERS } from './landingHomeContent';
import { TARIFF_LEVELS } from '../tariffs/tariffsData';
import { BLOG_POSTS, blogPath } from '../../../shared/blog';

const candidate = {
  id: 'u1',
  candidateId: 'c1',
  username: 'maria',
  displayName: 'Мария',
  role: 'candidate',
} as unknown as AuthUser;
const admin = { ...candidate, role: 'admin' } as unknown as AuthUser;

const FEED_STATS: LandingStats = {
  ...LANDING_STATS_SNAPSHOT,
  activeCount: 712_000,
  sourceCount: 324,
  remoteCount: 155_319,
  reach: { companies: 67_726, sources: 13_514, newToday: 5_976 },
  feed: Array.from({ length: 12 }, (_, index) => ({
    title: `Бухгалтер ${index}`,
    salary: '120 000 — 140 000 ₽ в месяц',
    meta: 'Офис · Москва · Сбер',
    href: `/vacancies/job/accountant-${index}`,
  })),
};

function render(session?: AuthUser | null, stats: LandingStats = FEED_STATS) {
  return renderToStaticMarkup(<LandingPage onNavigate={vi.fn()} session={session} stats={stats} />);
}

describe('LandingPage (B569, mockup 01-home)', () => {
  it('leads with the approved hero, lead and both actions', () => {
    const html = render();
    expect(html).toContain('Выберите роль. <span>Остальное подготовим\u00a0мы</span>');
    expect(html).toContain('Не ищите работу. Выбирайте');
    expect(html).toContain('Загрузите резюме или расскажите о себе');
    expect(html).toMatch(/href="\/signup\?from=home" class="btn primary lg ps-guest">Найти роль</u);
    expect(html).toMatch(/href="\/app" class="btn primary lg ps-member">Открыть кабинет</u);
    expect(html).toContain('<a href="/vacancies">свежие вакансии</a>');
    expect(html).toContain('Скачать для');
    expect(html).toContain('/downloads/openqareer-macos.dmg');
    expect(html).toContain('/downloads/openqareer-windows.exe');
    expect(html.match(/class="macbadge"/gu)).toHaveLength(2);
  });

  it('has nine blocks in the approved order, and no tagline over the tools (B888)', () => {
    const html = render();
    const order = ['how', 'vacancies', 'tools', 'tariffs', 'faq', 'download', 'blog'].map((id) =>
      html.indexOf(`id="${id}"`),
    );
    expect(order.every((at) => at > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(html.indexOf('class="scr end"')).toBeGreaterThan(order[6] ?? 0);
    expect(html).not.toContain('Открыты всем');
    const blog = html.slice(html.indexOf('id="blog"'));
    const latest = [...BLOG_POSTS].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    for (const post of latest.slice(0, 3)) expect(blog).toContain(`href="${blogPath(post.slug)}"`);
    expect(html).toContain('href="/vacancies/moscow/accountant"');
  });

  it('has the nine screens and the tools anchor', () => {
    const html = render();
    expect(html.match(/class="scr[ "]/gu)).toHaveLength(9);
    expect(html).not.toContain('Что умеет OpenQareer');
    expect(html).toContain('id="tools"');
    expect(html).toContain('Попробуйте без регистрации');
    for (const href of ['/tools/salary-calculator', '/tools/resume', '/salaries', '/vacancies']) {
      expect(html).toContain(`href="${href}"`);
    }
  });

  it('counts unique vacancies with a date, never the 1.1 million records', () => {
    const html = render();
    expect(html).toContain('<b>712\u00a0000</b> вакансий в каталоге');
    expect(/<p class="count">.*?<\/p>/u.exec(html)?.[0]).not.toMatch(/компани|карьерн/iu);
    expect(html).not.toContain('обновлено');
    expect(html).not.toContain('1,1 млн');
  });

  it('heads the feed with new vacancies per day and the source count, no companies (B887)', () => {
    const html = render();
    const head = html.slice(html.indexOf('class="card-h k"'), html.indexOf('class="rows k"'));
    expect(head).toContain('<strong>5\u00a0976</strong> новых вакансий за сутки');
    expect(head).toContain('<strong>13\u00a0514</strong> источников');
    expect(head).not.toMatch(/компани|карьерн|hh\.ru|LinkedIn/iu);
  });

  it('feeds five rows with a match button between the vacancy and a short salary', () => {
    const html = render();
    expect(html.match(/<a class="v" href="\/vacancies\/job\/accountant-\d+">/gu)).toHaveLength(5);
    expect(html.match(/class="fit"/gu)).toHaveLength(5);
    expect(html).toContain('Узнать совпадение');
    expect(html).toContain('Бухгалтер 0');
    expect(html).toContain('Офис · Москва · Сбер');
    expect(html).toContain('120–140 тыс. ₽<small>в месяц</small>');
    expect(html).toContain('aria-pressed="false">Пауза</button>');
    // The button promises a calculation; no percent is invented for a guest.
    expect(html).not.toMatch(/\d\s?%/u);
  });

  it('falls back to the snapshot rows, linked to the catalog, before the first reading', () => {
    const html = render(undefined, LANDING_STATS_SNAPSHOT);
    expect(html).toContain(LANDING_STATS_SNAPSHOT.vacancies[0]?.title);
    expect(html).toContain('<a class="v" href="/vacancies">');
  });

  it('without a live reading the lines carry no number at all (B890 rule)', () => {
    const html = render(undefined, LANDING_STATS_SNAPSHOT);
    expect(html).toContain('<b>Вакансии</b> с сайтов работодателей');
    expect(html).not.toMatch(/<strong><\/strong> новых/u);
    expect(html).not.toMatch(/\b0 (новых|источник)/u);
    expect(html).not.toMatch(/712[\s\u00a0\u202f]?000/u);
  });

  it('prerenders tokens the server replaces, never a stale number', () => {
    const html = renderToStaticMarkup(
      <LandingPage onNavigate={vi.fn()} stats={landingTokenStats()} />,
    );
    for (const token of [
      '%%OQ_ACTIVE%%',
      '%%OQ_F0_HREF%%',
      '%%OQ_ACTIVE_WORD%%',
      '%%OQ_FRESH%%',
      '%%OQ_REACH_SOURCES%%',
      '%%OQ_F0_AMOUNT%%',
      '%%OQ_STATS_JSON%%',
    ]) {
      expect(html).toContain(token);
    }
    const served = applyLandingStats(html, FEED_STATS);
    expect(served).not.toContain('%%OQ_');
    expect(served).toContain('href="/vacancies/job/accountant-0"');
    expect(served).toContain('712 000');
    expect(served).toContain('<strong>5\u00a0976</strong> новых вакансий за сутки');
    expect(served).toContain('120–140 тыс. ₽<small>в месяц</small>');
  });

  it('shows the tariffs of tariffsData in order, Pro recommended first on a phone', () => {
    const html = render();
    expect(HOME_TIERS.map((tier) => tier.name)).toEqual(TARIFF_LEVELS.map((level) => level.name));
    expect(html).toContain('<span class="chip blue">Рекомендуем</span>');
    expect(html).toMatch(
      /class="btn primary" href="\/signup\?plan=pro&amp;from=home">Выбрать Pro</u,
    );
    expect(html).toContain('2 400 ₽');
    expect(html).not.toContain('Executive');
    expect(html.match(/aria-label="(Free|Standard|Pro|Max)"/gu)).toHaveLength(4);
    expect(html).not.toMatch(/пробн|24 час|без карты|возврат/iu);
  });

  it('keeps eight questions with links and the Mac app card', () => {
    const html = render();
    expect(html.match(/<details class="q">/gu)).toHaveLength(8);
    expect(html).toContain('href="/faq"');
    expect(html).toContain('В приложении: подключение hh.ru и LinkedIn');
  });

  it('publishes one organization graph with offers and no FAQPage', () => {
    const html = render();
    expect(html).toContain('"@type":"WebSite"');
    expect(html).toContain('"operatingSystem":"Web, macOS, Windows"');
    expect(html).not.toContain('"@type":"FAQPage"');
  });

  it('switches the header to the cabinet for a signed-in candidate', () => {
    const html = render(candidate);
    expect(html).toContain('Открыть кабинет');
    expect(html).toContain('href="/app"');
  });

  it('renders the console link for everyone, hidden until oq-auth-2.js marks an admin (B575)', () => {
    for (const html of [render(), render(candidate), render(admin)]) {
      expect(html).toMatch(
        /class="ps-btn is-cta ps-admin"[^>]*href="\/admin"|href="\/admin"[^>]*class="ps-btn is-cta ps-admin"/,
      );
    }
  });
});
