/**
 * B888: стрелки у «Инструменты» и «Скачать» в шапке серверных страниц. Те же правила,
 * что в src/features/site/publicSite.css; вынесены, чтобы catalogStyle.ts не рос.
 */
export const NAV_SPLIT_STYLE = `/* B888: «Инструменты» и «Скачать». Слово ведёт к блоку, стрелка рядом открывает список. */
.ps-nav.is-sections {
  gap: 0;
}
.ps-nav.is-sections > a,
.ps-sl > a {
  padding-left: 10px;
  padding-right: 10px;
  white-space: nowrap;
}
.ps-sl {
  position: relative;
  display: flex;
  border-radius: 8px;
}
.ps-nav .ps-sl > a {
  padding-right: 0;
}
/* До загрузки скрипта места под стрелку нет: резервируем, чтобы шапка не прыгала. */
.ps-nav .ps-sl:not(:has(.ps-sl-caret)) > a {
  margin-right: 30px;
}
.ps-sl-caret {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  margin: 0 -8px 0 -6px;
  padding: 0;
  border: 0;
  border-radius: 8px;
  background: none;
  color: inherit;
  cursor: pointer;
}
.ps-sl-caret:hover {
  color: var(--ps-ink);
}
.ps-sl-caret::before {
  content: '';
  grid-area: 1 / 1;
  width: 28px;
  height: 28px;
  border-radius: 7px;
  transition: background-color 0.18s;
}
.ps-sl-caret:hover::before,
.ps-sl-caret[aria-expanded='true']::before {
  background: var(--ps-bg-2);
}
.ps-nav .ps-sl-caret[aria-expanded='true']::before {
  background: var(--ps-blue-soft);
}
.ps-sl-caret[aria-expanded='true'] {
  color: var(--ps-blue);
}
.ps-sl-caret::after {
  content: '';
  grid-area: 1 / 1;
  position: relative;
  width: 12px;
  height: 12px;
  background: currentColor;
  -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12' fill='none' stroke='black' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M2.5 4.5 6 8l3.5-3.5'/%3E%3C/svg%3E") center / 12px no-repeat;
  mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12' fill='none' stroke='black' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='M2.5 4.5 6 8l3.5-3.5'/%3E%3C/svg%3E") center / 12px no-repeat;
  transition: transform 0.18s;
}
.ps-sl-caret[aria-expanded='true']::after {
  transform: rotate(180deg);
}
.ps-top .ps-sl-caret:focus-visible {
  outline-offset: -4px;
}
.ps-sl-list {
  display: grid;
}
.ps-sl-list[hidden] {
  display: none;
}
.ps-nav .ps-sl-list {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  z-index: 30;
  min-width: 280px;
  padding: 6px;
  background: var(--ps-surface);
  border: 1px solid var(--ps-line);
  border-radius: 12px;
  box-shadow: 0 12px 32px oklch(20% 0.02 255 / 0.12);
}
.ps-nav .ps-sl-list.is-short {
  min-width: 200px;
}
.ps-sl-list a {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  padding: 8px 12px;
  border-radius: 8px;
  color: var(--ps-ink);
}
.ps-sl-list a svg {
  flex: none;
  color: var(--ps-soft);
}
@media (max-width: 1080px) {
  .ps-menu:not([hidden]) {
    max-height: calc(100svh - 57px);
    overflow: auto;
    font-size: 16px;
  }
  .ps-menu .ps-sl {
    flex-wrap: wrap;
  }
  .ps-menu .ps-sl > a {
    flex: 1;
    padding-left: 12px;
  }
  .ps-menu .ps-sl-caret {
    margin: 0;
  }
  .ps-menu .ps-sl-list {
    flex-basis: 100%;
    padding: 0 0 6px 12px;
    font-size: 15px;
  }
  .ps-menu .ps-sl-list a {
    color: var(--ps-soft);
  }
}
`;
