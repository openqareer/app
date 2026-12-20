import { t } from '../../../../shared/i18n/t';
import { useId, useState, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { Icon } from '../kit';
import { DEFAULT_SORT, type SortState } from './model/responseList';

const sortOptions = (): readonly { readonly label: string; readonly sort: SortState }[] => [
  { label: t('По сроку действия'), sort: DEFAULT_SORT },
  { label: t('По дате отклика'), sort: { key: 'sent', direction: 'desc' } },
  { label: t('По компании'), sort: { key: 'company', direction: 'asc' } },
];

interface SortMenuProps {
  readonly sort: SortState;
  readonly onPick: (sort: SortState) => void;
  /** Первые дни на 390: кнопка стоит в заголовке списка (макет g20). */
  readonly heading?: ReactNode;
}

interface SortListProps {
  readonly id: string;
  readonly sort: SortState;
  readonly hidden: boolean;
  readonly onPick: (sort: SortState) => void;
  readonly onKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => void;
}

function SortList({ id, sort, hidden, onPick, onKeyDown }: SortListProps) {
  return (
    <ul
      className="ot-sort-menu"
      id={id}
      role="menu"
      aria-label={t('Сортировка')}
      hidden={hidden}
      onKeyDown={onKeyDown}
    >
      {sortOptions().map((item) => (
        <li role="none" key={item.label}>
          <button
            className="ot-sort-i"
            type="button"
            role="menuitemradio"
            aria-checked={item.sort.key === sort.key && item.sort.direction === sort.direction}
            onClick={() => onPick(item.sort)}
          >
            {item.label}
          </button>
        </li>
      ))}
    </ul>
  );
}

/** Сортировка для 390: на компьютере сортируют заголовки столбцов. */
export function SortMenu({ sort, onPick, heading }: SortMenuProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const closeOnEscape = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key === 'Escape') setOpen(false);
  };
  const button = (
    <button
      className="icon-btn ot-sortbtn"
      type="button"
      aria-haspopup="menu"
      aria-expanded={open}
      aria-controls={id}
      onClick={() => setOpen((value) => !value)}
      aria-label={heading ? t('Сортировка') : undefined}
      onKeyDown={closeOnEscape}
    >
      <Icon name="sortasc" />
      {heading ? null : <span className="ot-sortbtn-t">{t('Сортировка')}</span>}
    </button>
  );
  return (
    <div className={heading ? 'ot-sortm ot-sortm-h' : 'ot-sortm'}>
      {heading ? (
        <h2>
          {heading}
          {button}
        </h2>
      ) : (
        button
      )}
      <SortList
        id={id}
        sort={sort}
        hidden={!open}
        onKeyDown={closeOnEscape}
        onPick={(next) => {
          onPick(next);
          setOpen(false);
        }}
      />
    </div>
  );
}
