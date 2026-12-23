/** Блоки под результатом: что после регистрации, куда дальше и вопросы. */
import React from 'react';
import { ArrowRight, Calculator, FileText, ListBullets, ShieldCheck } from '@phosphor-icons/react';
import { grossForNetMonthly } from '../../../shared/countryFit/relocationEstimate';
import { t } from '../../../shared/i18n/t';
import { amountOf, relocationFacts } from './relocationFacts';
import { destinationCountries, formatMoney, isRussianPage } from './relocationLanguage';
import { countryName } from './RelocationWizard';
import { hasTranslation, siteHref } from './siteHref';

const afterSignupItems = () =>
  [
    [
      FileText,
      t('Документы'),
      'Pro',
      t('Что нужно для вашего пути и для семьи, по официальным источникам.'),
    ],
    [
      ShieldCheck,
      t('Ограничения профиля'),
      'Pro',
      t('Что в вашем опыте и дипломе мешает и как это обойти.'),
    ],
    [
      ListBullets,
      t('Вакансии в стране'),
      'Free',
      t('С релокацией и спонсорством визы, с процентом совпадения с вашим резюме.'),
    ],
    [
      Calculator,
      t('Экономика переезда'),
      'Free',
      t('Зарплата на руки и сравнение двух-трёх стран рядом.'),
    ],
  ] as const;

export function AfterSignup() {
  return (
    <section className="rl-s" aria-labelledby="rl-after">
      <div className="ps-wrap">
        <div className="rl-sh">
          <div>
            <span className="ps-label">{t('После регистрации')}</span>
            <h2 id="rl-after">{t('Документы и вакансии в стране')}</h2>
          </div>
          <p>{t('Ответы из шести вопросов уже будут в анкете, начинать заново не придётся.')}</p>
        </div>
        <div className="rl-after">
          {afterSignupItems().map(([Icon, title, plan, text]) => (
            <div key={title}>
              <span className="rl-ib">
                <Icon size={20} aria-hidden="true" />
              </span>
              <b>{title}</b>
              <span className={plan === 'Pro' ? 'ps-chip is-blue' : 'ps-chip is-ok'}>{plan}</span>
              <p>{text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// «Вакансии с релокацией» returns with a live /vacancies/relocation (410 for now).
function nextLinks(): readonly (readonly [string, string])[] {
  const calculator = [
    '/tools/salary-calculator',
    t('Калькулятор зарплаты на руки по странам'),
  ] as const;
  if (!isRussianPage()) {
    const links = [
      calculator,
      ['/faq', t('Вопросы и ответы')],
      ['/tariffs', t('Тарифы и что в них входит')],
    ] as const;
    return links.filter(([href]) => hasTranslation(href));
  }
  return [
    ['/vacancies/relocation', t('Вакансии с релокацией в открытом каталоге')],
    calculator,
    ['/salaries/germany', t('Зарплаты в Германии на руки')],
    ['/tools/resume', t('Резюме для работодателя за рубежом')],
    ['/tools/interview-questions', t('Вопросы на собеседовании')],
    ['/faq#abroad', t('Все вопросы о переезде')],
  ];
}

function salaryAnswer(): string {
  const facts = relocationFacts();
  return t(
    'Например, с {gross} до налогов в Германии остаётся {net} на руки в месяц (ставки 2026 года). Чтобы получать {target} на руки, нужно около {needed} до налогов.',
    {
      gross: formatMoney(facts.germanGross, 'EUR'),
      net: formatMoney(facts.germanNet, 'EUR'),
      target: formatMoney(3_000, 'EUR'),
      needed: formatMoney(grossForNetMonthly('DE', 3_000) ?? 0, 'EUR'),
    },
  );
}

type Question = readonly [string, string];

function salaryQuestions(): readonly Question[] {
  const facts = relocationFacts();
  return [
    [
      t('Какая зарплата нужна для Blue Card в Германии?'),
      t(
        '{blueCard} в год до налогов по общему правилу и {reduced} для IT-специалистов без диплома и отдельных категорий, которые называют правила.',
        { blueCard: amountOf(facts.blueCard), reduced: amountOf(facts.blueCardReduced) },
      ),
    ],
    [
      t('Можно ли переехать без оффера?'),
      t(
        'Да. Есть визы для поиска работы, например Chancenkarte в Германии, и удалённая работа за границей по визе цифрового кочевника.',
      ),
    ],
    [
      t('Откуда пороги зарплаты?'),
      t(
        'С официальных сайтов стран: make-it-in-germany.com, gov.uk, u.ae и других. Под каждой карточкой — ссылка и дата проверки.',
      ),
    ],
    [t('Сколько я буду получать на руки?'), salaryAnswer()],
  ];
}

export function relocationFaq(): readonly Question[] {
  const countries = destinationCountries().map(countryName).join(', ');
  return [
    [
      t('Как найти работу за границей?'),
      t(
        'Выберите путь переезда под ваш профиль. Это оффер компании с разрешением на работу, виза для поиска работы или удалённая работа из другой страны. Оценка показывает, какие пути открыты вам.',
      ),
    ],
    [
      t('Это гарантия, что мне дадут визу?'),
      t(
        'Нет. Мы сверяем ваши ответы с официальными правилами и показываем, какие пути открыты. Решение принимает консульство или миграционная служба страны.',
      ),
    ],
    [
      t('Какие страны вы оцениваете?'),
      t(
        '{countries}. Если для страны нет проверенного правила, карточка так и говорит и даёт официальный источник.',
        { countries },
      ),
    ],
    ...salaryQuestions(),
  ];
}

export function NextAndFaq() {
  const faq = relocationFaq();
  return (
    <section className="rl-s" aria-labelledby="rl-faq">
      <div className="ps-wrap">
        <nav className="rl-next" aria-label={t('Что дальше')}>
          <b>{t('Что дальше')}</b>
          <div>
            {nextLinks().map(([href, text]) => (
              <a key={href} href={siteHref(href)}>
                {text} <ArrowRight size={14} aria-hidden="true" />
              </a>
            ))}
          </div>
        </nav>
        <span className="ps-label">{t('Вопросы')}</span>
        <h2 id="rl-faq">{t('Вопросы о релокации')}</h2>
        <div className="ps-faq" itemScope itemType="https://schema.org/FAQPage">
          {faq.map(([question, answer]) => (
            <details
              key={question}
              itemScope
              itemProp="mainEntity"
              itemType="https://schema.org/Question"
            >
              <summary itemProp="name">{question}</summary>
              <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                <p itemProp="text">{answer}</p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
