import { placeLabel } from '../../../i18n/placeLabel';
import { t } from '../../../../../shared/i18n/t';
import { useState } from 'react';
import type { B640CompanyCity } from '../../../../../shared/b640Companies';
import { Button, Dialog, Icon, Switch } from '../../kit';
import { formatCount } from '../format';
import { placeChips } from './listModel';
import type { CompanyListQuery } from './useCompanyList';

export type Place = Pick<CompanyListQuery, 'relocation' | 'city'>;

export interface PlaceFiltersProps {
  readonly place: Place;
  readonly cities: readonly B640CompanyCity[];
  readonly onChange: (place: Place) => void;
}

const NO_PLACE: Place = { relocation: false, city: null };

function placeCount(place: Place): number {
  return placeChips(place).length;
}

function CityField({
  draft,
  cities,
  onPick,
}: {
  readonly draft: Place;
  readonly cities: PlaceFiltersProps['cities'];
  readonly onPick: (city: string | null) => void;
}) {
  return (
    <div className="field">
      <label htmlFor="co-city">{t('Город')}</label>
      <select
        id="co-city"
        value={draft.city ?? ''}
        onChange={(event) => onPick(event.target.value || null)}
      >
        <option value="">{t('Любой город')}</option>
        {cities.map((city) => (
          <option key={city.name} value={city.name}>
            {`${placeLabel(city.name)} · ${formatCount(city.count)}`}
          </option>
        ))}
        {draft.city && !cities.some((city) => city.name === draft.city) ? (
          <option value={draft.city}>{placeLabel(draft.city)}</option>
        ) : null}
      </select>
    </div>
  );
}

function FiltersDialog({
  place,
  cities,
  onChange,
  onClose,
}: PlaceFiltersProps & { readonly onClose: () => void }) {
  const [draft, setDraft] = useState<Place>(place);
  const apply = () => {
    onChange(draft);
    onClose();
  };
  const footer = (
    <>
      <Button variant="quiet" onClick={() => setDraft(NO_PLACE)}>
        {t('Сбросить')}
      </Button>
      <Button variant="primary" onClick={apply}>
        {t('Показать компании')}
      </Button>
    </>
  );
  return (
    <Dialog open onClose={onClose} title={t('Фильтры')} footer={footer}>
      <div className="field co-reloc">
        <span id="co-reloc-l">
          <Icon name="plane" />
          {t('Помогают с релокацией')}
        </span>
        <Switch
          labelledBy="co-reloc-l"
          checked={draft.relocation}
          onChange={(relocation) => setDraft({ ...draft, relocation })}
        />
      </div>
      <CityField draft={draft} cities={cities} onPick={(city) => setDraft({ ...draft, city })} />
    </Dialog>
  );
}

/** Кнопка «Фильтры» макета v10: релокация и город; число — сколько выбрано. */
export function FiltersButton(props: PlaceFiltersProps) {
  const [open, setOpen] = useState(false);
  const count = placeCount(props.place);
  return (
    <>
      <Button icon="funnel" onClick={() => setOpen(true)}>
        {count ? t('Фильтры · {count}', { count }) : t('Фильтры')}
      </Button>
      {open ? <FiltersDialog {...props} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

/** Выбранные релокация и город — чипы со снятием и «Сбросить всё» (v10g). */
export function PlaceChips({ place, onChange }: Pick<PlaceFiltersProps, 'place' | 'onChange'>) {
  const chips = placeChips(place);
  if (!chips.length) return null;
  const without = (id: 'relocation' | 'city'): Place =>
    id === 'relocation' ? { ...place, relocation: false } : { ...place, city: null };
  return (
    <ul className="vt-chips" aria-label={t('Выбранные фильтры')}>
      {chips.map((chip) => (
        <li key={chip.id}>
          <span className="vt-chip">
            {chip.id === 'relocation' ? <Icon name="plane" /> : null}
            {chip.id === 'city' ? placeLabel(chip.label) : chip.label}
            <button
              type="button"
              aria-label={t('Убрать: {label}', {
                label: chip.id === 'city' ? placeLabel(chip.label) : chip.label,
              })}
              onClick={() => onChange(without(chip.id))}
            >
              <Icon name="close" />
            </button>
          </span>
        </li>
      ))}
      <li>
        <button className="vt-reset" type="button" onClick={() => onChange(NO_PLACE)}>
          {t('Сбросить всё')}
        </button>
      </li>
    </ul>
  );
}
