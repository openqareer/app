import React from 'react';
import { SiteLink } from './SiteLink';
import { preloadAuthPages } from './authPagesLoader';
import { PublicFooter, PublicHeader } from './PublicSiteChrome';
import { rich } from '../i18n/rich';
import { SUPPORT_EMAIL, TELEGRAM_BOT_URL, TELEGRAM_COMMUNITY_URL } from './publicSiteContent';
import { supportStructuredData } from './publicSiteStructuredData';
import { PageLink, StructuredData } from './PublicDocShell';
import { isAbroad, pageHref } from './pageHref';
import { t } from '../../../shared/i18n/t';

export function supportTitle(): string {
  return isAbroad()
    ? t('Поддержка OpenQareer: почта и Telegram-бот')
    : t('Поддержка OpenQareer: почта, Telegram-бот и сообщество');
}

export function supportDescription(): string {
  return isAbroad()
    ? t(
        'Поддержка OpenQareer: support@openqareer.com. Отвечаем в течение рабочего дня на вопросы о резюме, вакансиях и тарифах.',
      )
    : t(
        'Поддержка OpenQareer: support@openqareer.com, Telegram-бот @openqareer_bot. Отвечаем в течение рабочего дня на вопросы о резюме, вакансиях и тарифах.',
      );
}

interface HelpPageProps {
  readonly onNavigate: (path: string) => void;
  readonly signedIn?: boolean;
  readonly isAdmin?: boolean;
}

function HelpShell({
  onNavigate,
  signedIn = false,
  isAdmin = false,
  title,
  structuredData,
  current,
  children,
}: HelpPageProps & {
  readonly current?: 'faq';
  readonly title: string;
  readonly structuredData: Record<string, unknown>;
  readonly children: React.ReactNode;
}) {
  React.useEffect(() => {
    document.title = title;
  }, [title]);
  return (
    <div className="ps">
      <a className="ps-skip" href="#main">
        {t('К содержимому')}
      </a>
      <StructuredData data={structuredData} />
      <PublicHeader
        onNavigate={onNavigate}
        onLanding={false}
        signedIn={signedIn}
        isAdmin={isAdmin}
        current={current}
      />
      <main id="main" className="ps-wrap ps-page">
        {children}
      </main>
      <PublicFooter onNavigate={onNavigate} onLanding={false} signedIn={signedIn} />
    </div>
  );
}

function Crumbs({ current, onNavigate }: { current: string; onNavigate: (p: string) => void }) {
  return (
    <nav className="ps-crumbs" aria-label={t('Навигационная цепочка')}>
      <PageLink to="/" onNavigate={onNavigate}>
        OpenQareer
      </PageLink>{' '}
      / <span aria-current="page">{current}</span>
    </nav>
  );
}

/** Бот один на всех языках; группа пользователей говорит по-русски, и на других языках её нет. */
function TelegramChannels() {
  const community = isAbroad() ? null : TELEGRAM_COMMUNITY_URL;
  return (
    <>
      <div className="ps-channel">
        <h3>{t('Telegram-бот')}</h3>
        <p>
          {t(
            'Уведомления об откликах и интервью приходят в Telegram. Вопросы поддержки пишите на почту.',
          )}
        </p>
        <a className="ps-btn" href={TELEGRAM_BOT_URL} rel="noopener">
          {t('Открыть @openqareer_bot')}
        </a>
      </div>
      {community ? (
        <div className="ps-channel">
          <h3>{t('Сообщество')}</h3>
          <p>{t('Группа пользователей OpenQareer: новости продукта, идеи и обсуждения.')}</p>
          <a className="ps-btn" href={community} rel="noopener">
            {t('Вступить в группу')}
          </a>
        </div>
      ) : null}
    </>
  );
}

function SupportChannels() {
  return (
    <>
      <div className="ps-channels">
        <div className="ps-channel">
          <h3>{t('Почта')}</h3>
          <p>
            {t(
              'Для вопросов по оплате, данным и аккаунту. Возврат денег тоже по письму. Пишите с адреса, на который зарегистрирован аккаунт.',
            )}
          </p>
          <a className="ps-btn is-primary" href={`mailto:${SUPPORT_EMAIL}`}>
            {SUPPORT_EMAIL}
          </a>
        </div>
        <TelegramChannels />
      </div>
    </>
  );
}

function LegalDocumentLinks() {
  const href = (path: string) => pageHref(path) ?? path;
  return (
    <div className="ps-req">
      <b>{t({ id: 'site.legal', message: 'Документы' })}</b>
      <span>
        <a href={href('/legal/terms')}>{t('Оферта')}</a>,{' '}
        <a href={href('/legal/consent')}>{t('согласие')}</a>,{' '}
        <a href={href('/legal/privacy')}>{t('персональные данные')}</a>.
      </span>
    </div>
  );
}

function quickLinks(): readonly { readonly href: string; readonly text: string }[] {
  return [
    { href: '/faq', text: t('Все вопросы и ответы') },
    { href: '/faq#cancel', text: t('Как отменить подписку') },
    { href: '/faq#delete-data', text: t('Как выгрузить или удалить данные') },
    { href: '/faq#mac-install', text: t('Как установить приложение на Mac') },
    { href: '/faq#what-is-ats', text: t('Как проверить резюме на ATS') },
    { href: '/faq#remote-work', text: t('Как найти удалённую работу') },
  ].flatMap((link) => {
    const href = pageHref(link.href);
    return href ? [{ ...link, href }] : [];
  });
}

function SupportChecklists() {
  return (
    <>
      <div className="ps-checklist">
        <h2>{t('Чтобы ответ пришёл быстрее')}</h2>
        <ol>
          <li>{t('Укажите email аккаунта.')}</li>
          <li>{t('Опишите, что делали и что произошло, по шагам.')}</li>
          <li>{t('Приложите снимок экрана, если что-то выглядит не так.')}</li>
          <li>
            {t('Не присылайте пароли и данные банковских карт: поддержка их не запрашивает.')}
          </li>
        </ol>
      </div>
      <div className="ps-checklist">
        <h2>{t('Частые вопросы')}</h2>
        <ul className="ps-qlinks">
          {quickLinks().map((link) => (
            <li key={link.href}>
              <a href={link.href}>{link.text}</a>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

/** На другом языке вход берёт свой язык при открытии страницы: обычная ссылка. */
function SupportSignup({ onNavigate }: { onNavigate: (p: string) => void }) {
  const label = t('Загрузить резюме бесплатно');
  if (isAbroad()) {
    return (
      <a href={pageHref('/signup') ?? '/signup'} className="ps-btn is-primary">
        {label}
      </a>
    );
  }
  return (
    <SiteLink
      to="/signup"
      className="ps-btn is-primary"
      onNavigate={onNavigate}
      onWarm={preloadAuthPages}
    >
      {label}
    </SiteLink>
  );
}

function SupportExtras({ onNavigate }: { onNavigate: (p: string) => void }) {
  return (
    <>
      <SupportChecklists />
      <div className="ps-cta-box">
        <div>
          <h2>{t('Ещё не зарегистрированы?')}</h2>
          <p>{t('Соберите профиль из резюме и посмотрите подходящие вакансии.')}</p>
        </div>
        <div className="ps-cta">
          <SupportSignup onNavigate={onNavigate} />
        </div>
      </div>
      <LegalDocumentLinks />
    </>
  );
}

/** «… в разделе «Вопросы и ответы».» — ссылка внутри предложения. */
function SupportIntro({ onNavigate }: { onNavigate: (p: string) => void }) {
  return (
    <p className="ps-intro">
      {rich(
        t(
          'Вопрос по аккаунту, оплате или работе кабинета: выберите удобный канал. Поддержка отвечает в течение рабочего дня. Частые ответы собраны в разделе <a>«Вопросы и ответы»</a>.',
        ),
        {
          a: (text) => (
            <PageLink to="/faq" onNavigate={onNavigate}>
              {text}
            </PageLink>
          ),
        },
      )}
    </p>
  );
}

export function SupportPage({ onNavigate, signedIn, isAdmin }: HelpPageProps) {
  return (
    <HelpShell
      onNavigate={onNavigate}
      signedIn={signedIn}
      isAdmin={isAdmin}
      title={supportTitle()}
      structuredData={supportStructuredData()}
    >
      <Crumbs current={t('Поддержка')} onNavigate={onNavigate} />
      <h1>{t('Поддержка OpenQareer')}</h1>
      <SupportIntro onNavigate={onNavigate} />
      <h2 className="ps-contact-h">{t('Как связаться с поддержкой')}</h2>
      <SupportChannels />
      <SupportExtras onNavigate={onNavigate} />
    </HelpShell>
  );
}

export const NOT_FOUND_TITLE = 'Страница не найдена | OpenQareer';

/** B535: unknown addresses answer 404 with a way back instead of the landing. */
export function NotFoundPage({ onNavigate, signedIn, isAdmin }: HelpPageProps) {
  return (
    <HelpShell
      onNavigate={onNavigate}
      signedIn={signedIn}
      isAdmin={isAdmin}
      title={NOT_FOUND_TITLE}
      structuredData={{}}
    >
      <h1>Такой страницы нет</h1>
      <p className="ps-intro">
        Адрес набран с ошибкой или страницу убрали. Начните с главной, каталога вакансий или ответов
        на частые вопросы.
      </p>
      <p className="ps-cta">
        <SiteLink to="/" className="ps-btn is-primary" onNavigate={onNavigate}>
          На главную
        </SiteLink>
        <a href="/vacancies" className="ps-btn">
          Каталог вакансий
        </a>
        <SiteLink to="/faq" className="ps-btn is-ghost" onNavigate={onNavigate}>
          Вопросы и ответы
        </SiteLink>
      </p>
    </HelpShell>
  );
}
