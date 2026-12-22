/**
 * B925: логотип на главной поднимает в самый верх, с других страниц ведёт на главную своего
 * языка. Статические страницы делают то же в `public/assets/oq-chrome-4.js`.
 */
const withoutSlash = (path: string): string => path.replace(/\/+$/u, '') || '/';

/** `true` — человек уже на `home`: страница поднята наверх, переходить некуда. */
export function scrollHomeIfThere(home: string): boolean {
  if (withoutSlash(window.location.pathname) !== withoutSlash(home)) return false;
  const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({ top: 0, behavior: still ? 'instant' : 'smooth' });
  return true;
}

export function openHome(home: string, navigate: (path: string) => void): void {
  if (!scrollHomeIfThere(home)) navigate(home);
}
