import React, { useEffect, useMemo, useState } from 'react';
import { FileText, Globe, Target } from '@phosphor-icons/react';
import {
  estimateRelocation,
  type RelocationAnswers,
} from '../../../shared/countryFit/relocationEstimate';
import { PublicFooter, PublicHeader } from './PublicSiteChrome';
import { t } from '../../../shared/i18n/t';
import { AfterSignup, NextAndFaq } from './RelocationAfter';
import { relocationFacts } from './relocationFacts';
import { RelocationResults } from './RelocationResults';
import { RelocationWizard } from './RelocationWizard';
import { relocationExample, relocationLocale } from './relocationLanguage';
import { relocationPaths } from './relocationPaths';
import { hasTranslation, siteHref } from './siteHref';
import { useRelocationRates } from './useRelocationRates';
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

function heroLead(): string {
  const body = t(
    'Не рейтинг «лучших стран», а пути релокации, которые открыты именно вам, с вашим гражданством, профессией, языком и семьёй. По официальным правилам 2026 года, у каждой цифры есть источник.',
  );
  return `${relocationLocale().opening()} ${body}`;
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

const WAY_ICONS = { offer: FileText, search: Target, remote: Globe } as const;

function ThreeWays({ citizenship }: { readonly citizenship: string }) {
  const { ways, summary } = relocationPaths(citizenship);
  return (
    <section className="rl-s" aria-labelledby="rl-ways">
      <div className="ps-wrap">
        <span className="ps-label">{t('Как уезжают работать')}</span>
        <h2 id="rl-ways">{t('Как найти работу за границей')}</h2>
        <div className="rl-paths">
          {ways.map(({ kind, title, text }) => (
            <Way key={kind} icon={WAY_ICONS[kind]} title={title} text={text} />
          ))}
        </div>
        <p className="rl-answer">
          <b>{t('Коротко:')}</b> {summary}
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
  const rates = useRelocationRates(relocationLocale().converts);
  const cards = useMemo(() => estimateRelocation(shown, rates), [shown, rates]);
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
        <ThreeWays citizenship={shown.citizenship} />
        <RelocationResults
          answers={shown}
          cards={cards}
          isExample={!answers}
          shareHref={shareHref}
          onCountriesChange={(countries) => remember({ ...shown, countries })}
        />
        <AfterSignup />
        <NextAndFaq citizenship={shown.citizenship} />
      </main>
      <PublicFooter onNavigate={onNavigate} onLanding={false} signedIn={signedIn} planBar />
    </div>
  );
}
