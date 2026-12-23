import { interfaceLocale, t } from '../../../../../shared/i18n/t';
import './bar.css';
import type { ReactNode } from 'react';
import type { RoleTitlesRu } from '../../career/roleLabel';
import { Icon } from '../../kit';
import type { MoneyCurrency } from '../format';
import { placeLabel } from '../../../i18n/placeLabel';
import {
  REMOTE_LOCATION,
  currencySymbol,
  dateLabel,
  formatLabel,
  hasChosen,
  type ListFilters,
} from './filterModel';
import { RelocationHelpChip } from './relocationCondition';
import { inline } from './wideModel';

export interface WideBarProps {
  /** «Вакансии по роли» (g05): чипы без крестиков, «Все фильтры» последним. */
  readonly linked?: boolean;
  readonly filters: ListFilters;
  readonly currency: MoneyCurrency;
  readonly roleTitlesRu?: RoleTitlesRu | undefined;
  readonly sheetOpen: boolean;
  readonly onChange: (filters: ListFilters) => void;
  readonly onOpenSheet: () => void;
  readonly onReset: () => void;
  /** Включено условие профиля о переезде (B839): чип с крестиком, и на g05 тоже. */
  readonly onDropRelocationHelp?: (() => void) | undefined;
  /** 390: действия списка продолжают ленту чипов. */
  readonly tail?: ReactNode;
}

const WHERE_WORDS = { ru: t('в России'), remote: t('удалённо'), abroad: t('за рубежом') } as const;

const REMOTE_WORDS = { ru: t('удалённо из России'), any: t('удалённо из любой страны') } as const;

/** «Москва, удалённо из России» — всё, что выбрано в «Где работать». */
export function whereLabel(filters: ListFilters): string {
  const remote = filters.where?.includes('remote') || filters.locations.includes(REMOTE_LOCATION);
  const parts = [
    ...filters.locations.filter((place) => place !== REMOTE_LOCATION).map(placeLabel),
    ...(filters.where ?? []).filter((id) => id !== 'remote').map((id) => WHERE_WORDS[id]),
    ...(filters.remoteFrom
      ? [REMOTE_WORDS[filters.remoteFrom]]
      : remote
        ? [WHERE_WORDS.remote]
        : []),
    ...(filters.reloc ? [t('с переездом')] : []),
  ];
  const text = parts.join(', ');
  return text ? text[0]!.toLocaleUpperCase(interfaceLocale()) + text.slice(1) : '';
}

const WEEK = '7';

interface ChipDef {
  readonly key: string;
  readonly label: string;
  readonly drop: string;
  readonly without: ListFilters;
}

function chosenChips(filters: ListFilters, currency: MoneyCurrency): readonly ChipDef[] {
  const chips: ChipDef[] = [];
  if (filters.roles.length > 0) {
    chips.push({
      key: 'roles',
      label: t('Роли · {count}', { count: filters.roles.length }),
      drop: t('Роли'),
      without: { ...filters, roles: [] },
    });
  }
  const where = whereLabel(filters);
  if (where) {
    const without = { ...filters, locations: [], where: [], remoteFrom: undefined, reloc: false };
    chips.push({ key: 'where', label: t('Где: {where}', { where }), drop: t('Где'), without });
  }
  if (filters.formats.length > 0) {
    const label = t('Формат: {formats}', {
      formats: filters.formats.map((id) => inline(formatLabel(id))).join(', '),
    });
    chips.push({ key: 'formats', label, drop: t('Формат'), without: { ...filters, formats: [] } });
  }
  if (filters.moneyFrom !== null) {
    const label = t('От {thousands} тыс. {sign}', {
      thousands: filters.moneyFrom,
      sign: currencySymbol(currency),
    });
    chips.push({ key: 'money', label, drop: label, without: { ...filters, moneyFrom: null } });
  }
  if (filters.date !== 'any' && filters.date !== WEEK) {
    const label = t('Дата: {dateLabel}', { dateLabel: dateLabel(filters.date) });
    chips.push({ key: 'date', label, drop: label, without: { ...filters, date: 'any' } });
  }
  if (filters.hideApplied) {
    chips.push({
      key: 'applied',
      label: t('Без откликов'),
      drop: t('Без откликов'),
      without: { ...filters, hideApplied: false },
    });
  }
  return chips;
}

function ChosenChip(props: {
  label: string;
  drop: string;
  onOpen: () => void;
  onDrop: () => void;
}) {
  return (
    <span className="vw-chip is-x">
      <button type="button" aria-haspopup="dialog" onClick={props.onOpen}>
        {props.label}
      </button>
      <button
        className="vw-cx"
        type="button"
        aria-label={t('Убрать: {drop}', { drop: props.drop })}
        onClick={props.onDrop}
      >
        <Icon name="close" />
      </button>
    </span>
  );
}

/** Панель подборки (g14): «Все фильтры», чипы выбранного, «За неделю», «Сбросить всё». */
export function WideFiltersBar(props: WideBarProps) {
  const { filters, onChange } = props;
  const week = filters.date === WEEK;
  const linked = props.linked === true;
  const all = (
    <button className="vw-chip" type="button" aria-haspopup="dialog" aria-expanded={props.sheetOpen} onClick={props.onOpenSheet}>
      <Icon name="sliders" />
      {t('Все фильтры')}
    </button>
  );
  return (
    <div className="vw-fbar" role="group" aria-label={t('Фильтры вакансий')}>
      {linked ? null : all}
      {chosenChips(filters, props.currency).map((chip) =>
        linked ? (
          // g05: у подборки по роли чипы без крестика — выбор меняют в листе.
          <button className="vw-chip" type="button" key={chip.key} aria-pressed="true" aria-haspopup="dialog" onClick={props.onOpenSheet}>
            {chip.label}
          </button>
        ) : (
          <ChosenChip
            key={chip.key}
            label={chip.label}
            drop={chip.drop}
            onOpen={props.onOpenSheet}
            onDrop={() => onChange(chip.without)}
          />
        ),
      )}
      {props.onDropRelocationHelp ? (
        <RelocationHelpChip onDrop={props.onDropRelocationHelp} />
      ) : null}
      <button
        className="vw-chip"
        type="button"
        aria-pressed={week}
        onClick={() => onChange({ ...filters, date: week ? 'any' : WEEK })}
      >
        {t('За неделю')}
      </button>
      {linked ? all : null}
      {!linked && hasChosen(filters) ? (
        <button className="btn is-quiet" type="button" onClick={props.onReset}>
          {t('Сбросить всё')}
        </button>
      ) : null}
      {props.tail ? <div className="vm-tail">{props.tail}</div> : null}
    </div>
  );
}
