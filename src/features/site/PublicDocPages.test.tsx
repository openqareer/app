import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { FaqPage } from './FaqPage';
import { compareRows } from './tariffsPageContent';
import { TariffsPage } from './TariffsPage';
import { faqTopics } from './faqPageContent';
import { faqStructuredData, tariffsStructuredData } from './publicSiteStructuredData';

const noop = () => {};

describe('/faq page', () => {
  const html = renderToStaticMarkup(<FaqPage onNavigate={noop} />);

  it('shows 58 questions in eight topics with the first answer of each open on desktop', () => {
    expect(faqTopics()).toHaveLength(8);
    expect(faqTopics().flatMap((topic) => topic.items)).toHaveLength(58);
    expect((html.match(/class="pg-qa[^"]*is-first/gu) ?? []).length).toBe(8);
    expect(html).toContain('Какую работу выбрать и как её найти');
  });

  it('keeps the button inside h3, no anchor mark, and says nothing about trials', () => {
    expect(html).toMatch(/<h3><button[^>]*aria-expanded/u);
    expect(html).not.toContain('Коротко');
    expect(html).not.toMatch(/24 час|пробн/iu);
    expect(html).toContain('href="/signup?from=faq"');
  });

  it('puts exactly the visible answers into FAQPage JSON-LD', () => {
    const graph = (faqStructuredData() as { '@graph': Record<string, unknown>[] })['@graph'];
    const faq = graph.find((node) => node['@type'] === 'FAQPage') as {
      mainEntity: { name: string; acceptedAnswer: { text: string } }[];
    };
    expect(faq.mainEntity).toHaveLength(58);
    faq.mainEntity.forEach((entity) => {
      expect(html).toContain(entity.name);
      expect(html).toContain(entity.acceptedAnswer.text);
    });
  });
});

describe('/tariffs page', () => {
  const html = renderToStaticMarkup(<TariffsPage onNavigate={noop} />);

  it('lists the four tariffs with Pro recommended and filled', () => {
    ['Free', 'Standard', 'Pro', 'Max'].forEach((name) => expect(html).toContain(name));
    expect(html).not.toContain('Executive');
    expect(html).toContain('Рекомендуем');
    expect(html).toContain('pg-btn is-primary" href="/signup?plan=pro&amp;from=tariffs"');
    expect(html).toContain('Сопроводительное письмо и резюме под вакансию: 150 в месяц');
    expect(html).not.toMatch(/автоотклик|скоро/iu);
    expect(html).toContain('ИИ карьерный консультант: без ограничений');
    expect(html).not.toMatch(/ходов|токен|анонимный режим/iu);
    expect(html).not.toContain('Эксперт проверит');
    expect(html).toContain('/signup?from=tariffs-doubt');
  });

  it('shows every mechanic of the comparison table without a fold button', () => {
    expect((html.match(/<tr/gu) ?? []).length).toBe(1 + compareRows().length);
    expect(html).not.toContain('Все возможности тарифов');
    expect(html).toContain('Хочу в компанию');
    expect(html).toContain('Подготовка отклика на сайтах работодателей и ATS');
  });

  it('promises no trial or card-free sign-up and keeps refund by letter only', () => {
    expect(html).not.toMatch(/пробн|без карты|24 час|в течение \d+ дн/iu);
    expect(html).toContain('Можно ли вернуть деньги?');
    expect(html).toContain('support@openqareer.com');
    expect(JSON.stringify(tariffsStructuredData())).toContain('SoftwareApplication');
  });
});
