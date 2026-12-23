import React from 'react';
import { Check } from '@phosphor-icons/react';
import { DocCrumbs, PublicDocShell, type DocPageProps } from './PublicDocShell';
import { TariffComparison } from './TariffComparison';
import {
  paymentFaq,
  planCards,
  replyModes,
  tariffsTitle,
  type PlanCard,
} from './tariffsPageContent';
import { t } from '../../../shared/i18n/t';
import { pageHref } from './pageHref';
import { tariffsStructuredData } from './publicSiteStructuredData';

/** Pro стоит третьим: его карточка выделена и на телефоне открыта первой. */
const PROMOTED = 2;

function Plan({ card }: Readonly<{ card: PlanCard }>) {
  const hint = card.hint ? pageHref(card.hint.href) : null;
  return (
    <div className={`pg-tc${card.recommended ? ' is-hl' : ''}`}>
      <span className="pg-nm">
        {card.name}
        {card.recommended ? <span className="pg-chip is-blue">{t('Рекомендуем')}</span> : null}
      </span>
      <span className="pg-who">{card.who}</span>
      <span className="pg-pr">{card.price}</span>
      <span className="pg-tm">{card.term}</span>
      <ul>
        {card.lead ? <li className="is-all">{card.lead}</li> : null}
        {card.points.map((point) => (
          <li key={point}>
            <Check size={16} className="pg-icon" aria-hidden="true" />
            {point}
          </li>
        ))}
      </ul>
      {hint ? (
        <a className="pg-link pg-tr" href={hint}>
          {card.hint?.text}
        </a>
      ) : null}
      <a
        className={`pg-btn${card.recommended ? ' is-primary' : ''}`}
        href={pageHref(card.cta.href) ?? card.cta.href}
      >
        {card.cta.label}
      </a>
    </div>
  );
}

/** Cards swipe sideways on a phone, Pro first, with one dot per card. */
function PlanRow() {
  const cards = planCards();
  const row = React.useRef<HTMLDivElement>(null);
  const [active, setActive] = React.useState(PROMOTED);
  React.useEffect(() => {
    const node = row.current;
    if (!node || !window.matchMedia('(max-width: 760px)').matches) return;
    const cards = Array.from(node.children) as HTMLElement[];
    const first = cards[0]?.offsetLeft ?? 0;
    node.scrollLeft = (cards[PROMOTED]?.offsetLeft ?? 0) - first;
  }, []);
  const onScroll = () => {
    const node = row.current;
    if (!node) return;
    const cards = Array.from(node.children) as HTMLElement[];
    const first = cards[0]?.offsetLeft ?? 0;
    const at = cards.reduce(
      (best, card, index) =>
        Math.abs(card.offsetLeft - first - node.scrollLeft) <
        Math.abs((cards[best]?.offsetLeft ?? 0) - first - node.scrollLeft)
          ? index
          : best,
      0,
    );
    setActive(at);
  };
  return (
    <>
      <div
        className="pg-tp pg-swipe"
        ref={row}
        onScroll={onScroll}
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- keyboard scroll of the card row
        tabIndex={0}
        role="group"
        aria-label={t('Тарифы, листаются вбок')}
      >
        {cards.map((card) => (
          <Plan key={card.id} card={card} />
        ))}
      </div>
      <div className="pg-dots" aria-hidden="true">
        {cards.map((card, index) => (
          <span key={card.id} className={index === active ? 'is-on' : undefined} />
        ))}
      </div>
    </>
  );
}

function ReplyModes() {
  return (
    <div
      className="pg-modes pg-swipe"
      // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- keyboard scroll of the card row
      tabIndex={0}
      role="group"
      aria-label={t('Шаги, листаются вбок')}
    >
      {replyModes().map((mode) => (
        <div key={mode.title} className={`pg-mode${mode.accent ? ' is-accent' : ''}`}>
          <span className={`pg-chip${mode.accent ? ' is-blue' : ''}`}>{mode.badge}</span>
          <h3>{mode.title}</h3>
          <p>{mode.text}</p>
        </div>
      ))}
    </div>
  );
}

function More({ link }: Readonly<{ link?: { readonly text: string; readonly href: string } }>) {
  const href = link ? pageHref(link.href) : null;
  if (!link || !href) return null;
  return (
    <>
      {' '}
      <a href={href}>{link.text}</a>.
    </>
  );
}

function PaymentFaq() {
  return (
    <div className="pg-faq">
      {paymentFaq().map((column) => (
        <div key={column[0]?.q}>
          {column.map((item) => (
            <details key={item.q} className="pg-q" open={item.open}>
              <summary>{item.q}</summary>
              <div className="pg-a">
                {item.a}
                <More link={item.more} />
              </div>
            </details>
          ))}
        </div>
      ))}
    </div>
  );
}

function TariffsHero() {
  return (
    <section className="pg-hero is-short">
      <div className="ps-wrap">
        <span className="pg-eyebrow">{t({ id: 'site.pricing', message: 'Тарифы' })}</span>
        <h1>{t('От выбора роли до оффера: тарифы OpenQareer')}</h1>
        <p className="pg-lead">
          {t(
            'Начните бесплатно: должности под ваш опыт, вакансии и 2 отклика в месяц с резюме и письмом. Нужно больше откликов, ролей и тренировок? Выберите платный тариф.',
          )}
        </p>
      </div>
    </section>
  );
}

function ReplyModesSection() {
  return (
    <section className="pg-sec">
      <div className="ps-wrap">
        <div className="pg-sh">
          <div>
            <span className="pg-label">{t('Как работают отклики')}</span>
            <h2>{t('Отклик в одно нажатие')}</h2>
          </div>
          <p>
            {t(
              'ИИ собирает отклик, вы нажимаете один раз, приложение отправляет. Без вашего нажатия ничего не уйдёт.',
            )}
          </p>
        </div>
        <ReplyModes />
      </div>
    </section>
  );
}

function PaymentSection() {
  return (
    <section className="pg-sec">
      <div className="ps-wrap">
        <div className="pg-sh">
          <div>
            <span className="pg-label">{t({ id: 'site.faq', message: 'Вопросы' })}</span>
            <h2>{t('Об оплате')}</h2>
          </div>
        </div>
        <PaymentFaq />
      </div>
    </section>
  );
}

function freeTools(): readonly { readonly href: string; readonly text: string }[] {
  return [
    { href: '/tools/salary-calculator', text: t('калькулятор зарплаты на руки') },
    { href: '/tools/interview-questions', text: t('вопросы на собеседовании') },
    { href: '/tools/relocation', text: t('оценка переезда') },
  ].flatMap((tool) => {
    const href = pageHref(tool.href);
    return href ? [{ ...tool, href }] : [];
  });
}

/** Инструменты без регистрации, которые есть на языке страницы; нет ни одного — нет и абзаца. */
function FreeTools() {
  const tools = freeTools();
  if (tools.length === 0) return null;
  return (
    <p className="pg-small pg-free-tools">
      {t('Без регистрации уже доступны:')}{' '}
      {tools.map((tool, index) => (
        <React.Fragment key={tool.href}>
          {index > 0 ? ', ' : null}
          <a className="pg-link" href={tool.href}>
            {tool.text}
          </a>
        </React.Fragment>
      ))}
      .
    </p>
  );
}

export function TariffsPage({ onNavigate, signedIn, isAdmin }: DocPageProps) {
  return (
    <PublicDocShell
      onNavigate={onNavigate}
      signedIn={signedIn}
      isAdmin={isAdmin}
      title={tariffsTitle()}
      current="tariffs"
      structuredData={tariffsStructuredData()}
    >
      <DocCrumbs current={t({ id: 'site.pricing', message: 'Тарифы' })} onNavigate={onNavigate} />
      <TariffsHero />
      <section className="pg-sec is-first">
        <div className="ps-wrap">
          <PlanRow />
          <FreeTools />
        </div>
      </section>
      <ReplyModesSection />
      <TariffComparison />
      <PaymentSection />
    </PublicDocShell>
  );
}
