import React from 'react';
import { List } from '@phosphor-icons/react';
import { BrandMark } from '../brand/BrandMark';
import {
  brandLabel,
  chromeHomeHref,
  chromeHref,
  cookieSettingsLabel,
  footerAbout,
  headerActionLabels,
  MENU_ID,
  menuLabel,
  pageSiteCode,
  PLAN_BAR,
  planBarLabel,
  PUBLIC_FOOTER_COLUMNS,
  PUBLIC_NAV,
  PUBLIC_TOOLS,
  sectionsLabel,
  SUPPORT_CONTACT,
  visibleLinks,
  type ChromeLink,
  type PublicSection,
} from '../../../shared/publicSiteChrome';
import { openHome, scrollHomeIfThere } from './brandHome';
import { SiteLink } from './SiteLink';
import { shouldHandleInApp } from './siteLinkClick';
import { preloadAuthPages } from './authPagesLoader';
import { PublicSplitNav, openInShell } from './PublicSplitNav';
import { SiteLanguageSwitcher } from './SiteLanguageSwitcher';
import { SiteLanguageSuggestion } from './SiteLanguageSuggestion';

export interface PublicChromeProps {
  readonly onNavigate: (path: string) => void;
  /** Kept for callers; section links are absolute on every page now. */
  readonly onLanding?: boolean;
  readonly signedIn: boolean;
  /** Administrators also get a link to the console. */
  readonly isAdmin?: boolean;
  /** Nav section that gets `aria-current="page"`. */
  readonly current?: PublicSection;
}

/** Paths the SPA opens without a document load; the rest are plain links. */
const IN_APP =
  /^\/(faq|support|login|signup|tools\/(resume|relocation|country-fit)|legal\/[a-z-]+)?$/u;

function ChromeAnchor({
  link,
  onNavigate,
  current,
}: {
  readonly link: ChromeLink;
  readonly onNavigate: (path: string) => void;
  readonly current?: boolean;
}) {
  const aria = current ? ({ 'aria-current': 'page' } as const) : {};
  if (!link.external && IN_APP.test(link.href)) {
    return (
      <SiteLink to={link.href} onNavigate={onNavigate} {...aria}>
        {link.label}
      </SiteLink>
    );
  }
  return (
    <a href={link.href} rel={link.external ? 'noopener' : undefined} {...aria}>
      {link.label}
    </a>
  );
}

/**
 * Кнопка шапки. На другом языке это обычная ссылка с полной загрузкой: вход и кабинет берут
 * свой язык при открытии страницы, а маршрутизатор приложения знает только русские адреса.
 */
function HeaderLink({
  to,
  className,
  onNavigate,
  onWarm,
  children,
}: {
  readonly to: string;
  readonly className: string;
  readonly onNavigate: (path: string) => void;
  readonly onWarm?: () => void;
  readonly children: React.ReactNode;
}) {
  if (pageSiteCode() !== 'ru') {
    return (
      <a href={chromeHref(to) ?? to} className={className}>
        {children}
      </a>
    );
  }
  return (
    <SiteLink to={to} className={className} onNavigate={onNavigate} onWarm={onWarm}>
      {children}
    </SiteLink>
  );
}

function BrandLink({ onNavigate }: Pick<PublicChromeProps, 'onNavigate'>) {
  const mark = <BrandMark variant="lockup" size={26} />;
  if (pageSiteCode() !== 'ru') {
    const home = chromeHomeHref();
    const toTop = (event: React.MouseEvent<HTMLAnchorElement>) => {
      if (shouldHandleInApp(event) && scrollHomeIfThere(home)) event.preventDefault();
    };
    return (
      <a href={home} className="ps-brand" aria-label={brandLabel()} onClick={toTop}>
        {mark}
      </a>
    );
  }
  return (
    <SiteLink
      to="/"
      className="ps-brand"
      onNavigate={(path) => openHome(path, onNavigate)}
      aria-label={brandLabel()}
    >
      {mark}
    </SiteLink>
  );
}

/**
 * B574: both pairs of actions are rendered; `oq-auth-2.js` marks a signed-in
 * visitor on `<html>` before the first paint and CSS shows one pair, so the
 * header never redraws «Войти» into «Открыть кабинет» after the session check.
 * B575, B576: an administrator marked the same way sees «Администрирование»
 * in place of «Открыть кабинет»; the server still checks access to /admin.
 */
function HeaderActions({ onNavigate }: Pick<PublicChromeProps, 'onNavigate'>) {
  return (
    <>
      <HeaderLink
        to="/login"
        className="ps-btn is-cta ps-guest"
        onNavigate={onNavigate}
        onWarm={preloadAuthPages}
      >
        {headerActionLabels.signIn}
      </HeaderLink>
      <HeaderLink to="/app" className="ps-btn is-cta ps-member" onNavigate={onNavigate}>
        {headerActionLabels.workspace}
      </HeaderLink>
      <HeaderLink to="/admin" className="ps-btn is-cta ps-admin" onNavigate={onNavigate}>
        {headerActionLabels.admin}
      </HeaderLink>
    </>
  );
}

/** On phones the header hides «Войти»; the section menu keeps the way in. */
function MenuLogin({ onNavigate }: Pick<PublicChromeProps, 'onNavigate'>) {
  return (
    <HeaderLink
      to="/login"
      className="ps-menu-login ps-guest"
      onNavigate={onNavigate}
      onWarm={preloadAuthPages}
    >
      {headerActionLabels.signIn}
    </HeaderLink>
  );
}

function NavLinks({
  where,
  onNavigate,
  current,
}: Pick<PublicChromeProps, 'onNavigate' | 'current'> & { readonly where: 'nav' | 'menu' }) {
  return (
    <>
      {visibleLinks(PUBLIC_NAV).map((item) => {
        const isCurrent = item.id !== undefined && item.id === current;
        // Список инструментов пуст, пока ни один не переведён: тогда остаётся слово.
        const hasList =
          item.list === 'download' ||
          (item.list === 'tools' && visibleLinks(PUBLIC_TOOLS).length > 0);
        return item.list && hasList ? (
          <PublicSplitNav
            key={item.href}
            list={item.list}
            where={where}
            link={item}
            current={isCurrent}
          />
        ) : (
          <ChromeAnchor key={item.href} link={item} onNavigate={onNavigate} current={isCurrent} />
        );
      })}
    </>
  );
}

function useMenu() {
  const [open, setOpen] = React.useState(() => openInShell(MENU_ID));
  const button = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || document.querySelector('.ps-sl-list:not([hidden])')) return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);
  const menu = React.useRef<HTMLElement>(null);
  React.useEffect(() => {
    const box = menu.current;
    if (!open || !box) return undefined;
    // A link to a block of this page leaves the menu open over the block;
    // it closes after the click has been followed, while the link is still in the page.
    const onClick = (event: MouseEvent) => {
      const link = (event.target as HTMLElement).closest('a');
      // Якорь блока: на другом языке он начинается с префикса (`/de#how`).
      if (link?.getAttribute('href')?.includes('#')) window.setTimeout(() => setOpen(false), 0);
    };
    box.addEventListener('click', onClick);
    return () => box.removeEventListener('click', onClick);
  }, [open]);
  return { open, setOpen, button, menu };
}

/** B569: header shared by every public page (mockup `header()`), with a section menu on phones. */
export function PublicHeader({ onNavigate, current }: PublicChromeProps) {
  const { open, setOpen, button, menu } = useMenu();
  return (
    <>
      <SiteLanguageSuggestion />
      <header className="ps-top">
        <div className="ps-wrap ps-top-row">
          <BrandLink onNavigate={onNavigate} />
          <nav className="ps-nav is-sections" aria-label={sectionsLabel()}>
            <NavLinks where="nav" onNavigate={onNavigate} current={current} />
          </nav>
          <div className="ps-top-actions">
            <SiteLanguageSwitcher where="bar" />
            <HeaderActions onNavigate={onNavigate} />
            <button
              ref={button}
              type="button"
              className="ps-menu-btn"
              aria-label={menuLabel()}
              aria-expanded={open}
              aria-controls={MENU_ID}
              data-ps-menu=""
              onClick={() => setOpen((value) => !value)}
            >
              <List size={22} aria-hidden="true" />
            </button>
          </div>
        </div>
        <nav
          ref={menu}
          className="ps-menu"
          id={MENU_ID}
          aria-label={sectionsLabel()}
          hidden={!open}
        >
          {/* Drawn when opened: server-rendered pages copy the nav in with
            oq-chrome-4.js, and /salaries keeps to a 20 KB budget. */}
          {open ? <NavLinks where="menu" onNavigate={onNavigate} current={current} /> : null}
          {open ? <SiteLanguageSwitcher where="menu" /> : null}
          <MenuLogin onNavigate={onNavigate} />
        </nav>
      </header>
    </>
  );
}

/** B569: «Free навсегда» strip above the footer on tool, salary and vacancy pages. */
export function PublicPlanBar() {
  const href = chromeHref(PLAN_BAR.href);
  return (
    <aside className="ps-plan" aria-label={planBarLabel()}>
      <div className="ps-wrap">
        <span>
          <b>{PLAN_BAR.strong}</b>
          {PLAN_BAR.rest}
        </span>
        {href ? (
          <a className="ps-plan-link" href={href}>
            {PLAN_BAR.label}
          </a>
        ) : null}
      </div>
    </aside>
  );
}

/** B569: footer from the shared columns (mockup `FOOTER`). */
export function PublicFooter({
  onNavigate,
  planBar = false,
}: PublicChromeProps & { readonly planBar?: boolean }) {
  const columns = PUBLIC_FOOTER_COLUMNS.map((column) => ({
    title: column.title,
    links: visibleLinks(column.links),
  })).filter((column) => column.links.length > 0);
  return (
    <>
      {planBar ? <PublicPlanBar /> : null}
      <footer className="ps-footer">
        <div className="ps-wrap ps-footer-grid">
          <div>
            <BrandLink onNavigate={onNavigate} />
            <p className="ps-footer-about">{footerAbout()}</p>
          </div>
          {columns.map((column) => (
            <div className="ps-footer-group" key={column.title}>
              <b>{column.title}</b>
              {column.links.map((link) => (
                <ChromeAnchor key={link.href} link={link} onNavigate={onNavigate} />
              ))}
            </div>
          ))}
          <div className="ps-footer-legal">
            <span>© {new Date().getFullYear()} OpenQareer</span>
            <span>{SUPPORT_CONTACT}</span>
            {/* Opens the cookie notice from public/assets/oq-analytics-7.js. */}
            <button type="button" className="ps-footer-cookie" data-oq-consent-open="">
              {cookieSettingsLabel()}
            </button>
          </div>
        </div>
      </footer>
    </>
  );
}

/** FAQ answer text with named fragments turned into links. */
export function FaqAnswer({
  text,
  links,
}: {
  readonly text: string;
  readonly links?: readonly { readonly text: string; readonly href: string }[];
}) {
  if (!links || links.length === 0) return <p>{text}</p>;
  const parts: React.ReactNode[] = [];
  let rest = text;
  links.forEach((link, index) => {
    const at = rest.indexOf(link.text);
    if (at < 0) return;
    parts.push(rest.slice(0, at));
    parts.push(
      <a key={index} href={link.href}>
        {link.text}
      </a>,
    );
    rest = rest.slice(at + link.text.length);
  });
  parts.push(rest);
  return <p>{parts}</p>;
}
