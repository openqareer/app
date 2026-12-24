import { placeLabel } from '../../../i18n/placeLabel';
import { t } from '../../../../../shared/i18n/t';
import { useEffect, useState } from 'react';
import type { CandidateCompanyFilter } from '../../../../../shared/candidateCompany';
import { Button, Dialog, Icon } from '../../kit';
import { getB640CompanyPage } from '../companiesApi';
import { companyWord, formatCount } from '../format';
import type { CompanyList, CompanyListQuery } from '../list/useCompanyList';

type Draft = Pick<CompanyListQuery, 'filter' | 'relocation' | 'city'>;

const EMPTY: Draft = { filter: 'all', relocation: false, city: null };

/** Сколько компаний покажет выбор в окне; пока не пришло — `null`. */
function useDraftTotal(draft: Draft, search: string): number | null {
  const [total, setTotal] = useState<number | null>(null);
  const { filter, relocation, city } = draft;
  useEffect(() => {
    let alive = true;
    const controller = new AbortController();
    setTotal(null);
    getB640CompanyPage({ filter, relocation, city, search }, controller.signal)
      .then((page) => alive && setTotal(page.total))
      // Число на кнопке необязательно: без него кнопка называется «Показать компании».
      .catch(() => undefined);
    return () => {
      alive = false;
      controller.abort();
    };
  }, [filter, relocation, city, search]);
  return total;
}

function Option(props: {
  readonly on: boolean;
  readonly label: string;
  readonly count: number;
  readonly onToggle: () => void;
}) {
  return (
    <button className="chip" type="button" aria-pressed={props.on} onClick={props.onToggle}>
      {props.on ? <Icon name="check" /> : null}
      {props.label}
      <span className="cn num">{formatCount(props.count)}</span>
    </button>
  );
}

function Show({ list, draft, set }: SheetBodyProps) {
  const counts = list.counts;
  if (!counts) return null;
  const only = (filter: CandidateCompanyFilter) =>
    set({ ...draft, filter: draft.filter === filter ? 'all' : filter });
  return (
    <fieldset className="cow-set">
      <legend>{t('Показывать')}</legend>
      <div className="chips">
        <Option
          on={draft.relocation}
          label={t('Помогают с переездом')}
          count={counts.relocation}
          onToggle={() => set({ ...draft, relocation: !draft.relocation })}
        />
        {counts.contacts === null ? null : (
          <Option
            on={draft.filter === 'contacts'}
            label={t('Есть мои связи')}
            count={counts.contacts}
            onToggle={() => only('contacts')}
          />
        )}
        <Option
          on={draft.filter === 'recruiter'}
          label={t('Рекрутер известен')}
          count={counts.recruiter}
          onToggle={() => only('recruiter')}
        />
      </div>
    </fieldset>
  );
}

interface SheetBodyProps {
  readonly list: CompanyList;
  readonly draft: Draft;
  readonly set: (draft: Draft) => void;
}

function Cities({ list, draft, set }: SheetBodyProps) {
  if (!list.cities.length) return null;
  return (
    <fieldset className="cow-set">
      <legend>{t('Города')}</legend>
      <div className="chips">
        {list.cities.map((city) => (
          <Option
            key={city.name}
            on={draft.city === city.name}
            label={placeLabel(city.name)}
            count={city.count}
            onToggle={() => set({ ...draft, city: draft.city === city.name ? null : city.name })}
          />
        ))}
      </div>
    </fieldset>
  );
}

function Sheet({ list, onClose }: { readonly list: CompanyList; readonly onClose: () => void }) {
  const { filter, relocation, city, search } = list.query;
  const [draft, set] = useState<Draft>({ filter, relocation, city });
  const total = useDraftTotal(draft, search);
  const apply = () => {
    list.setFilter(draft.filter);
    list.setPlace({ relocation: draft.relocation, city: draft.city });
    onClose();
  };
  const footer = (
    <>
      <Button onClick={apply}>
        {total === null
          ? t('Показать компании')
          : t('Показать {count} {companyWord}', {
              count: formatCount(total),
              companyWord: companyWord(total),
            })}
      </Button>
      <Button variant="quiet" onClick={() => set(EMPTY)}>
        {t('Сбросить')}
      </Button>
    </>
  );
  return (
    <Dialog open onClose={onClose} title={t('Фильтры')} footer={footer}>
      <Show list={list} draft={draft} set={set} />
      <Cities list={list} draft={draft} set={set} />
    </Dialog>
  );
}

/** Кнопка «Фильтры» макета g18 и её окно (g18z). */
export function WideFiltersButton({ list }: { readonly list: CompanyList }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className="chip cow-more-f"
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
      >
        <Icon name="sliders" />
        {t('Фильтры')}
      </button>
      {open ? <Sheet list={list} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
