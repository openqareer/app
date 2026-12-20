import { t } from '../../../../../shared/i18n/t';
import { useEffect, useRef, type ReactNode, type RefObject } from 'react';
import { useNarrowScreen } from '../../career/useNarrowScreen';
import type { RoleTitlesRu } from '../../career/roleLabel';
import { Icon } from '../../kit';
import { type MoneyCurrency } from '../format';
import { FilterPane, type PaneProps } from './FilterPanes';
import { HiddenChip, type HiddenChipProps } from './HiddenChip';
import { CHIP_LIMIT, FILTER_KINDS, activeCount, chipsOf, hasChosen, labelOf, withoutChip, type FilterKind } from './filterModel';
import { useWideList } from './useWideList';
import { RelocationHelpItem } from './relocationCondition';
import { WideFiltersBar } from './WideFiltersBar';

export interface FiltersBarProps extends PaneProps, HiddenChipProps {
  readonly onDropRelocationHelp?: (() => void) | undefined;
  readonly openKind: FilterKind | null;
  readonly linked?: boolean;
  /** Боковой лист фильтров открыт (широкий экран). */
  readonly sheetOpen?: boolean;
  /** `null` — подборка ещё читается и число неполное (B728): кнопка без числа. */
  readonly shown: number | null;
  readonly onOpenKind: (kind: FilterKind | null) => void;
  readonly onOpenSheet: () => void;
  readonly onReset: () => void;
  /** B726: русские названия ролей поиска для чипов (`titlesRu` кампании). */
  readonly roleTitlesRu?: RoleTitlesRu;
  /** B821: на 390 действия списка стоят в конце ленты чипов. */
  readonly tail?: ReactNode;
}

export function RelocChip({ filters, onChange }: Pick<PaneProps, 'filters' | 'onChange'>) {
  return (
    <button className="chip vt-reloc" type="button" aria-pressed={filters.reloc} onClick={() => onChange({ ...filters, reloc: !filters.reloc })}>
      <Icon name="plane" />
      {t('Релокация')}
    </button>
  );
}

function Popover(props: FiltersBarProps & { kind: FilterKind }) {
  const { kind, shown, onOpenKind } = props;
  const search = FILTER_KINDS.find((entry) => entry.kind === kind)?.search ?? '';
  return (
    <div
      className="vt-pop"
      id={`pop-${kind}`}
      role="dialog"
      aria-label={t('Фильтры: {kind}', { kind: search })}
    >
      <div className="vt-pop-tabs" role="tablist" aria-label={t('Фильтры')}>
        {FILTER_KINDS.map((entry) => (
          <button key={entry.kind} className="vt-pop-tab" type="button" role="tab" aria-selected={entry.kind === kind} onClick={() => onOpenKind(entry.kind)}>
            {entry.name}
          </button>
        ))}
      </div>
      <FilterPane {...props} key={kind} kind={kind} />
      <HiddenChip showHidden={props.showHidden} onShowHidden={props.onShowHidden} />
      <div className="vt-pop-foot">
        <button className="btn is-quiet" type="button" onClick={props.onReset}>
          {t('Сбросить')}
        </button>
        <button className="btn is-primary" type="button" onClick={() => onOpenKind(null)}>
          {shown === null
            ? t('Показать')
            : t(
                'Показать {shown, plural, one {# вакансию} few {# вакансии} many {# вакансий} other {# вакансии}}',
                { shown },
              )}
        </button>
      </div>
    </div>
  );
}

function ChipItem({ label, onDrop }: { label: string; onDrop: () => void }) {
  return (
    <li>
      <span className="vt-chip">
        {label}
        <button type="button" aria-label={t('Убрать: {label}', { label })} onClick={onDrop}>
          <Icon name="close" />
        </button>
      </span>
    </li>
  );
}

function Chips({
  filters,
  roleTitlesRu,
  currency,
  onChange,
  onReset,
  onMore,
  onDropRelocationHelp,
  tail,
}: Pick<FiltersBarProps, 'filters' | 'roleTitlesRu' | 'currency' | 'onChange' | 'onReset' | 'onDropRelocationHelp' | 'tail'> & {
  onMore: () => void;
}) {
  const chips = chipsOf(filters, currency, roleTitlesRu);
  const shown = chips.slice(0, CHIP_LIMIT);
  const rest = chips.length - shown.length;
  return (
    <ul className="vt-chips" aria-label={t('Выбранные фильтры')}>
      <li className="only-mob">
        <RelocChip filters={filters} onChange={onChange} />
      </li>
      {onDropRelocationHelp ? <RelocationHelpItem onDrop={onDropRelocationHelp} /> : null}
      {shown.map((chip) => (
        <ChipItem
          key={`${chip.kind}:${chip.id}`}
          label={chip.label}
          onDrop={() => onChange(withoutChip(filters, chip))}
        />
      ))}
      {rest > 0 ? (
        <li>
          <button className="vt-more" type="button" onClick={onMore}>
            {t('+ ещё {rest}', { rest })}
          </button>
        </li>
      ) : null}
      {hasChosen(filters) ? (
        <li>
          <button className="vt-reset" type="button" onClick={onReset}>
            {t('Сбросить всё')}
          </button>
        </li>
      ) : null}
      {tail ? <li className="vm-tail">{tail}</li> : null}
    </ul>
  );
}

/** Поповер закрывается по Esc и по нажатию мимо панели фильтров. */
function useCloseOnOutside(active: boolean, root: RefObject<HTMLElement>, close: () => void): void {
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  });
  useEffect(() => {
    if (!active) return undefined;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closeRef.current();
    };
    const onPointer = (event: MouseEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) closeRef.current();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointer);
    };
  }, [active, root]);
}

interface BarParts {
  readonly props: FiltersBarProps;
  readonly root: RefObject<HTMLDivElement>;
  readonly more: () => void;
}

/** Панель фильтров: кнопки с поповером (до 1100), «Фильтры · N» и чипы (390). */
function DropBar({ props, root, more }: BarParts) {
  const { filters, currency, openKind, onOpenKind } = props;
  const phone = useNarrowScreen();
  return (
    <div ref={root} className="vt-filters" role="group" aria-label={t('Фильтры вакансий')}>
      <div className="vt-fbar">
        {FILTER_KINDS.map((entry) => {
          const open = openKind === entry.kind;
          return (
            <div className="vt-fwrap" key={entry.kind}>
              <button className="vt-fbtn" type="button" aria-haspopup="dialog" aria-expanded={open} aria-controls={`pop-${entry.kind}`} onClick={() => onOpenKind(open ? null : entry.kind)}>
                {labelOf(entry.kind, filters, currency as MoneyCurrency)}
                <Icon name="down" className="vt-chev" />
              </button>
              {open ? <Popover {...props} kind={entry.kind} /> : null}
            </div>
          );
        })}
        <div className="vt-fwrap">
          <RelocChip filters={filters} onChange={props.onChange} />
        </div>
      </div>
      <button className="vt-mfilter" type="button" aria-haspopup="dialog" aria-controls="vt-sheet" onClick={props.onOpenSheet}>
        <Icon name={phone ? 'sliders' : 'funnel'} />
        {phone ? t('Все фильтры') : t('Фильтры · {count}', { count: activeCount(filters) })}
      </button>
      <Chips filters={filters} roleTitlesRu={props.roleTitlesRu} currency={currency} onChange={props.onChange} onReset={props.onReset} onMore={more} onDropRelocationHelp={props.onDropRelocationHelp} tail={phone ? props.tail : undefined} />
    </div>
  );
}

export function FiltersBar(props: FiltersBarProps) {
  const { filters, currency, openKind, onOpenKind } = props;
  const root = useRef<HTMLDivElement>(null);
  const wide = useWideList();
  useCloseOnOutside(openKind !== null, root, () => onOpenKind(null));
  const more = () => {
    const first = chipsOf(filters, currency)[CHIP_LIMIT];
    props.onOpenSheet();
    if (first && !window.matchMedia('(max-width: 767px)').matches) onOpenKind(first.kind);
  };
  const phone = useNarrowScreen();
  if (wide || phone) {
    return <WideFiltersBar {...props} sheetOpen={props.sheetOpen === true} tail={phone ? props.tail : undefined} />;
  }
  return <DropBar props={props} root={root} more={more} />;
}
