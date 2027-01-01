import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  BLUE_CARD_GENERAL,
  OPPORTUNITY_CARD_FUNDS,
} from '../../../shared/countryFit/annualAmounts';
import { RelocationPage, relocationFacts } from './RelocationPage';

describe('relocation public first paint (B354)', () => {
  const html = renderToStaticMarkup(<RelocationPage onNavigate={() => {}} />);

  it('shows the example as three different countries with sources', () => {
    expect((html.match(/<h1[ >]/gu) ?? []).length).toBe(1);
    expect(html).toContain('Пример результата');
    expect((html.match(/<article/gu) ?? []).length).toBe(3);
    for (const country of ['Германия', 'ОАЭ', 'Грузия'])
      expect(html).toContain(`<h3>${country}</h3>`);
    expect(html).toContain('make-it-in-germany.com');
    expect(html).toContain('Предварительная оценка');
    expect(html).toContain('Загрузить резюме');
    expect(html).toContain('Скопировать ссылку');
    expect(html).toContain('Полная оценка в Pro');
    expect(html).toContain('Что дальше');
    expect(html).toContain('Три пути, которые вам открыты');
    for (const href of ['/salaries/germany', '/tools/resume', '/tools/interview-questions'])
      expect(html).toContain(`href="${href}"`);
    expect(html).toContain('href="/tools/relocation">В какую страну переехать');
    expect(html).toContain(
      'href="/vacancies/relocation">Вакансии с релокацией в открытом каталоге',
    );
    expect(html).toContain('Налога на доход нет');
    expect(html).not.toContain('пока недоступно');
  });

  it('takes every threshold from shared/countryFit', () => {
    const facts = relocationFacts();
    expect(facts.blueCard.amount).toBe(53_100);
    expect(facts.opportunity.amount).toBe(1_091);
    expect(facts.uaeRemote.currency).toBe('USD');
    expect(html).toContain('53 100 €');
    expect(html).toContain(`проверены ${facts.checkedAt.split('-').reverse().join('.')}`);
  });

  it('names the year of every yearly amount and when it was checked', () => {
    const text = html.replace(/<[^>]+>/gu, '').replace(/\s+/gu, ' ');
    const day = BLUE_CARD_GENERAL.checkedAt.split('-').reverse().join('.');
    expect(text).toContain(`Blue Card в Германии в ${BLUE_CARD_GENERAL.year} году — от 53 100 €`);
    expect(text.split(`по правилам ${OPPORTUNITY_CARD_FUNDS.year} года — от 1 091 €`)).toHaveLength(
      3,
    );
    expect(text.split('1 091 €')).toHaveLength(3);
    expect(text).toContain(`порог Blue Card на ${BLUE_CARD_GENERAL.year} год`);
    expect(text).toContain(`bundesanzeiger.de, проверено ${day}`);
    expect(text).not.toMatch(/официальным правилам \d{4}/u);
  });

  it('asks the first question with the step counter', () => {
    expect(html).toContain('Вопрос 1 из 6');
    expect(html).toContain('Какое у вас гражданство?');
    expect((html.match(/itemProp="mainEntity"/gu) ?? []).length).toBe(7);
  });
});
