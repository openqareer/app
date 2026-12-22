import React from 'react';
import { AppleLogo, WindowsLogo } from '@phosphor-icons/react';
import {
  DISCLOSURE_IDS,
  DISCLOSURE_LABELS,
  PUBLIC_DOWNLOADS,
  PUBLIC_TOOLS,
  visibleLinks,
  type ChromeLink,
  type PublicDisclosure,
} from '../../../shared/publicSiteChrome';

/**
 * B574, B888: «Инструменты» and «Скачать» in the header. The word is a link to
 * its block of the landing; a separate arrow button beside it opens the list
 * (a dropdown on wide screens, a group in the phone menu). Without the bundle
 * the word still works as a link; once React runs it draws the list on
 * opening, which keeps the links out of every page's HTML. The arrow is a
 * real button: Enter and Space open it, Escape or a click outside closes it.
 */
const SHELL_OPEN = 'data-ps-open';

/**
 * B574: a prerendered page runs its header with oq-chrome-4.js until the
 * bundle mounts, and that script notes the lists it opened on <html>. The
 * header React draws opens the same lists, then forgets the note so a later
 * page does not reopen them.
 */
export function openInShell(controls: string): boolean {
  if (typeof document === 'undefined') return false;
  const ids = (document.documentElement.getAttribute(SHELL_OPEN) ?? '').split(' ');
  if (!ids.includes(controls)) return false;
  const rest = ids.filter((id) => id && id !== controls).join(' ');
  document.documentElement.setAttribute(SHELL_OPEN, rest);
  return true;
}

/** Open state that Escape or a click outside `root` closes. */
function useDismissible(controls: string) {
  const [open, setOpen] = React.useState(() => openInShell(controls));
  const root = React.useRef<HTMLDivElement>(null);
  const caret = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    if (!open) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      caret.current?.focus();
    };
    const onClick = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
    };
  }, [open]);
  const toggle = () => setOpen((value) => !value);
  return { open, toggle, root, caret };
}

const DOWNLOAD_ICONS = { windows: WindowsLogo, apple: AppleLogo } as const;

function ListLinks({ list }: { readonly list: PublicDisclosure }) {
  if (list === 'tools') {
    return (
      <>
        {visibleLinks(PUBLIC_TOOLS).map((link: ChromeLink) => (
          <a key={link.href} href={link.href}>
            {link.label}
          </a>
        ))}
      </>
    );
  }
  return (
    <>
      {PUBLIC_DOWNLOADS.map((link) => {
        const Icon = DOWNLOAD_ICONS[link.icon];
        return (
          <a key={link.href} href={link.href}>
            <Icon size={18} weight="fill" aria-hidden="true" />
            {link.label}
          </a>
        );
      })}
    </>
  );
}

export function PublicSplitNav({
  list,
  where,
  link,
  current = false,
}: {
  readonly list: PublicDisclosure;
  readonly where: 'nav' | 'menu';
  readonly link: ChromeLink;
  readonly current?: boolean;
}) {
  const id = DISCLOSURE_IDS[list][where];
  const { open, toggle, root, caret } = useDismissible(id);
  // Static pages print only the word; the arrow comes with the script or the bundle,
  // which keeps the HTML of the size-budgeted pages (salaries, catalog) light.
  const [ready, setReady] = React.useState(false);
  React.useEffect(() => setReady(true), []);
  return (
    <div className="ps-sl" ref={root}>
      <a href={link.href} aria-current={current ? 'page' : undefined}>
        {link.label}
      </a>
      {ready || open ? (
        <button
          ref={caret}
          type="button"
          className="ps-sl-caret"
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          aria-label={DISCLOSURE_LABELS[list]}
          data-ps-disclosure=""
          onClick={toggle}
        />
      ) : null}
      {open ? (
        <div className={`ps-sl-list${list === 'download' ? ' is-short' : ''}`} id={id}>
          <ListLinks list={list} />
        </div>
      ) : null}
    </div>
  );
}
