import { interfaceLocale, t } from '../../../../shared/i18n/t';
import { countryLabel } from '../../../../shared/geo/countryNames';
import { useEffect, useId, useRef, useState } from 'react';
import { listWorldCountries } from '../../relocation/worldCountries';
import { Icon } from '../kit';
import { linkedConditionsField } from './careerPaths';
import { Chip } from './ConditionsWhere';

const FOUND = 6;
const FIELD = 'work-countries';
const isLinked = (): boolean => linkedConditionsField(window.location.search) === FIELD;

interface WorkCountriesProps {
  /** ISO-коды стран. */
  readonly value: readonly string[];
  readonly onChange: (next: readonly string[]) => void;
}

function findCountries(query: string, known: readonly string[]): readonly string[] {
  const lower = (text: string) => text.toLocaleLowerCase(interfaceLocale());
  const needle = lower(query.trim());
  if (!needle) return [];
  return listWorldCountries()
    .map(({ countryCode }) => countryCode)
    .filter((code) => !known.includes(code) && lower(countryLabel(code)).includes(needle))
    .slice(0, FOUND);
}

function CountrySearch({ known, onPick }: { readonly known: readonly string[]; readonly onPick: (code: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  useEffect(() => input.current?.focus(), []);
  const found = findCountries(query, known);
  return (
    <>
      <input
        ref={input}
        className="cc-input"
        type="search"
        aria-label={t('Найти: {what}', { what: t('Страна').toLocaleLowerCase(interfaceLocale()) })}
        autoComplete="off"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        // Enter в поиске не сохраняет всю форму.
        onKeyDown={(event) => {
          if (event.key === 'Enter') event.preventDefault();
        }}
      />
      {found.length > 0 ? (
        <div className="chips" role="group" aria-label={t('Найденные места')}>
          {found.map((code) => (
            <button className="chip is-add" type="button" key={code} onClick={() => onPick(code)}>
              <Icon name="plus" />
              {countryLabel(code)}
            </button>
          ))}
        </div>
      ) : null}
    </>
  );
}

/**
 * B922: страны, где кандидат вправе работать. Без них автоотклик за границу не уходит. Поле видно тому,
 * кого сюда привели настройки автооткликов или кто страны уже назвал: остальным экран как в макете c10.
 */
export function WorkCountries(props: WorkCountriesProps) {
  const [shown] = useState(() => props.value.length > 0 || isLinked());
  return shown ? <CountriesField {...props} /> : null;
}

function CountriesField({ value, onChange }: WorkCountriesProps) {
  const id = useId();
  const box = useRef<HTMLDivElement>(null);
  // Из настроек автооткликов приходят сразу к этому полю.
  useEffect(() => {
    if (isLinked()) box.current?.scrollIntoView?.({ block: 'center' });
  }, []);
  const [adding, setAdding] = useState(false);
  // Снятая страна остаётся чипом, пока открыт экран: её можно вернуть.
  const [known, setKnown] = useState(value);
  const toggle = (code: string) =>
    onChange(value.includes(code) ? value.filter((one) => one !== code) : [...value, code]);
  const add = (code: string) => {
    setKnown([...known, code]);
    onChange([...value, code]);
    setAdding(false);
  };
  return (
    <div className="cc-where" data-field={FIELD} ref={box}>
      <span className="cc-wp-l" id={id}>
        {t('Где вы можете работать без визы')}
      </span>
      <div className="chips" role="group" aria-labelledby={id}>
        {known.map((code) => (
          <Chip key={code} label={countryLabel(code)} pressed={value.includes(code)} onClick={() => toggle(code)} />
        ))}
        <button className="chip is-add" type="button" aria-expanded={adding} onClick={() => setAdding(!adding)}>
          <Icon name="plus" />
          {t('Страна')}
        </button>
      </div>
      {adding ? <CountrySearch known={known} onPick={add} /> : null}
    </div>
  );
}
