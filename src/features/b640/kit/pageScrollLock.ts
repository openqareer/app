/** Сколько окон сейчас держат страницу: вложенное закрывается раньше нижнего. */
let holders = 0;
let restore: (() => void) | null = null;

function lock(): () => void {
  const root = document.documentElement;
  const { overflow, paddingInlineEnd } = root.style;
  const bar = window.innerWidth - root.clientWidth;
  // Место полосы прокрутки занимает отступ: страница не сдвигается вбок.
  // `scrollbar-gutter` здесь не помог ни в Chromium, ни в WebKit.
  if (bar > 0) root.style.paddingInlineEnd = `${bar}px`;
  root.style.overflow = 'hidden';
  return () => {
    root.style.overflow = overflow;
    root.style.paddingInlineEnd = paddingInlineEnd;
  };
}

/**
 * Пока открыто окно, страница под ним не прокручивается и остаётся на своём месте.
 * Прод 31.12: колесо над коротким резюме и после конца длинного двигало страницу.
 */
export function holdPageScroll(): () => void {
  if (holders === 0) restore = lock();
  holders += 1;
  let held = true;
  return () => {
    if (!held) return;
    held = false;
    holders -= 1;
    if (holders > 0) return;
    restore?.();
    restore = null;
  };
}
