/** Блоки под результатом: что после регистрации, куда дальше и вопросы. */
import React from 'react';
import { ArrowRight, Calculator, FileText, ListBullets, ShieldCheck } from '@phosphor-icons/react';
import { t } from '../../../shared/i18n/t';
import { destinationCountries, relocationLocale } from './relocationLanguage';
import { relocationPaths, type RelocationQuestion } from './relocationPaths';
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

export function relocationFaq(
  citizenship: string = relocationLocale().citizenship,
): readonly RelocationQuestion[] {
  const { howToFind, questions } = relocationPaths(citizenship);
  const countries = destinationCountries(citizenship).map(countryName).join(', ');
  return [
    [t('Как найти работу за границей?'), howToFind],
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
    ...questions,
  ];
}

export function NextAndFaq({ citizenship }: { readonly citizenship: string }) {
  const faq = relocationFaq(citizenship);
  return (
    <section className="rl-s" aria-labelledby="rl-faq">
      <div className="ps-wrap">
        <nav className="rl-next" aria-label={t('Что дальше')}>
          <b>{t('Что дальше')}</b>
          <div>
            {relocationLocale()
              .nextLinks()
              .filter(([href]) => hasTranslation(href))
              .map(([href, text]) => (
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
