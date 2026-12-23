import React, { useEffect, useMemo, useState } from 'react';
import { FileText, Globe, Target } from '@phosphor-icons/react';
import {
  estimateRelocation,
  type RelocationAnswers,
} from '../../../shared/countryFit/relocationEstimate';
import { PublicFooter, PublicHeader } from './PublicSiteChrome';
import { t } from '../../../shared/i18n/t';
import { AfterSignup, NextAndFaq } from './RelocationAfter';
import { amountOf, relocationFacts } from './relocationFacts';
import { RelocationResults } from './RelocationResults';
import { RelocationWizard } from './RelocationWizard';
import { formatDate, isRussianPage, relocationExample } from './relocationLanguage';
import { hasTranslation, siteHref } from './siteHref';
import { RELOCATION_PATH, parseRelocationQuery, relocationQuery } from './relocationQuery';
import { ToolCrumbs } from './ToolCrumbs';

export const relocationTitle = (): string =>
  t('Работа за границей и релокация, пути по странам | OpenQareer');
export const relocationDescription = (): string =>
  t(
    'Шесть вопросов о работе за границей. По каждой стране лучший путь релокации, требования с официальным источником и зарплата до налогов.',
  );

function readAnswersFromLocation(): RelocationAnswers | undefined {
  if (typeof window === 'undefined') return undefined;
  return parseRelocationQuery(window.location.search);
}

/** Слоган про россиян — только для русской страницы. */
function heroLead(): string {
  const opening = isRussianPage()
    ? t('Работа за границей для россиян и не только.')
    : t({ id: 'relocation.lead.abroad', message: 'Работа за границей под ваш профиль.' });
  const body = t(
    'Не рейтинг «лучших стран», а пути релокации, которые открыты именно вам, с вашим гражданством, профессией, языком и семьёй. По официальным правилам 2026 года, у каждой цифры есть источник.',
  );
  return `${opening} ${body}`;
}

function Hero({
  answers,
  onComplete,
}: {
  readonly answers?: RelocationAnswers;
  readonly onComplete: (a: RelocationAnswers) => void;
}) {
  return (
    <section className="rl-hero">
      <div className="ps-wrap rl-grid">
        <div className="rl-copy-col">
          <span className="rl-eyebrow">{t('Оценка переезда · 6 вопросов · без регистрации')}</span>
          <h1>{t('Работа за границей: в какую страну вы можете переехать')}</h1>
          <p className="rl-lead">
            {heroLead()}
            {hasTranslation('/tools/salary-calculator') ? (
              <>
                {' '}
                {t('Хотите сравнить зарплаты после налогов?')}{' '}
                <a href={siteHref('/tools/salary-calculator')}>
                  {t('Калькулятор зарплаты на руки')}
                </a>
                .
              </>
            ) : null}
          </p>
        </div>
        <RelocationWizard initial={answers} onComplete={onComplete} />
      </div>
    </section>
  );
}

function Way({
  icon: Icon,
  title,
  text,
}: {
  readonly icon: typeof FileText;
  readonly title: string;
  readonly text: string;
}) {
  return (
    <div>
      <span className="rl-ib">
        <Icon size={20} aria-hidden="true" />
      </span>
      <span>
        <b>{title}</b>
        {text}
      </span>
    </div>
  );
}

function waysSummary(facts: ReturnType<typeof relocationFacts>): string {
  return t(
    'Blue Card в Германии от {blueCard} в год до налогов ({reduced} для IT-специалистов без диплома и отдельных категорий); Chancenkarte от {funds} в месяц на счёте; удалёнка из ОАЭ — от {remote} дохода в месяц. Пороги из официальных правил 2026 года, проверены {date}.',
    {
      blueCard: amountOf(facts.blueCard),
      reduced: amountOf(facts.blueCardReduced),
      funds: amountOf(facts.opportunity),
      remote: amountOf(facts.uaeRemote),
      date: formatDate(facts.checkedAt),
    },
  );
}

function ThreeWays() {
  const facts = relocationFacts();
  return (
    <section className="rl-s" aria-labelledby="rl-ways">
      <div className="ps-wrap">
        <span className="ps-label">{t('Как уезжают работать')}</span>
        <h2 id="rl-ways">{t('Как найти работу за границей')}</h2>
        <div className="rl-paths">
          <Way
            icon={FileText}
            title={t('Переезд под оффер компании')}
            text={t(
              'Работодатель оформляет разрешение. Например, Blue Card в Германии — от {amount} в год.',
              { amount: amountOf(facts.blueCard) },
            )}
          />
          <Way
            icon={Target}
            title={t('Виза для поиска работы')}
            text={t(
              'Приезжаете и ищете на месте. Например, Chancenkarte в Германии — от {amount} в месяц на счёте.',
              { amount: amountOf(facts.opportunity) },
            )}
          />
          <Way
            icon={Globe}
            title={t('Удалёнка из другой страны')}
            text={t(
              'Работаете на прежнего работодателя. Например, ОАЭ — от {amount} дохода в месяц.',
              { amount: amountOf(facts.uaeRemote) },
            )}
          />
        </div>
        <p className="rl-answer">
          <b>{t('Коротко:')}</b> {waysSummary(facts)}
        </p>
      </div>
    </section>
  );
}

function Crumbs() {
  return <ToolCrumbs trail={[{ label: t('В какую страну переехать') }]} />;
}

/** The answers live in the address: a copied link opens the same estimate. */
function useRelocationAnswers() {
  const [answers, setAnswers] = useState<RelocationAnswers | undefined>(readAnswersFromLocation);
  const shown = useMemo(() => answers ?? relocationExample(), [answers]);
  const cards = useMemo(() => estimateRelocation(shown), [shown]);
  useEffect(() => {
    document.title = relocationTitle();
  }, []);
  const remember = (next: RelocationAnswers, hash = '') => {
    setAnswers(next);
    window.history.replaceState(
      window.history.state,
      '',
      `${siteHref(RELOCATION_PATH)}${relocationQuery(next)}${hash}`,
    );
  };
  const complete = (next: RelocationAnswers) => {
    remember(next, '#result');
    document.getElementById('result')?.scrollIntoView({ block: 'start' });
  };
  return {
    answers,
    shown,
    cards,
    shareHref: `${siteHref(RELOCATION_PATH)}${relocationQuery(shown)}`,
    remember,
    complete,
  };
}

export { relocationFaq } from './RelocationAfter';
export { relocationFacts };

interface RelocationPageProps {
  readonly onNavigate: (path: string) => void;
  readonly signedIn?: boolean;
  readonly isAdmin?: boolean;
}

export function RelocationPage({
  onNavigate,
  signedIn = false,
  isAdmin = false,
}: RelocationPageProps) {
  const { answers, shown, cards, shareHref, remember, complete } = useRelocationAnswers();
  return (
    <div className="ps rl-page">
      <a className="ps-skip" href="#main">
        {t('К содержимому')}
      </a>
      <PublicHeader
        onNavigate={onNavigate}
        onLanding={false}
        signedIn={signedIn}
        isAdmin={isAdmin}
        current="tools"
      />
      <main id="main" className="ym-hide-content">
        <Crumbs />
        <Hero answers={answers} onComplete={complete} />
        <ThreeWays />
        <RelocationResults
          answers={shown}
          cards={cards}
          isExample={!answers}
          shareHref={shareHref}
          onCountriesChange={(countries) => remember({ ...shown, countries })}
        />
        <AfterSignup />
        <NextAndFaq />
      </main>
      <PublicFooter onNavigate={onNavigate} onLanding={false} signedIn={signedIn} planBar />
    </div>
  );
}
