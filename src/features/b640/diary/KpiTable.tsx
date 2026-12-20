import { t } from '../../../../shared/i18n/t';
import type { CSSProperties } from 'react';
import { Icon } from '../kit/Icon';
import type { KpiDraftRow } from './kpiModel';

export const HORIZON_OPTIONS = [
  ['', '—'],
  ['quarter', t('квартал')],
  ['year', t('год')],
  ['next_quarter', t({ id: 'diary.nextQuarterLower', message: 'дальше' })],
] as const;
export const SETTER_OPTIONS = [
  ['', '—'],
  ['manager', t('руководитель')],
  ['team', t('команда')],
  ['self', t('вы')],
] as const;

interface RowProps {
  readonly row: KpiDraftRow;
  readonly error?: string;
  readonly onChange: (id: string, patch: Partial<KpiDraftRow>) => void;
}

function Select({
  label,
  value,
  options,
  onChange,
}: {
  readonly label: string;
  readonly value: string;
  readonly options: readonly (readonly [string, string])[];
  readonly onChange: (value: string) => void;
}) {
  return (
    <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
      {options.map(([key, text]) => (
        <option key={key} value={key}>
          {text}
        </option>
      ))}
    </select>
  );
}

function TextCell({
  label,
  value,
  max,
  className,
  chars,
  onChange,
}: {
  readonly label: string;
  readonly value: string;
  readonly max: number;
  readonly className?: string;
  /** Ширина поля по значению, в знаках: столбец таблицы по содержимому (B645 d02l). */
  readonly chars?: number;
  readonly onChange: (value: string) => void;
}) {
  return (
    <input
      className={className}
      type="text"
      aria-label={label}
      value={value}
      style={chars ? ({ '--kp-ch': chars } as CSSProperties) : undefined}
      maxLength={max}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}

function OkToggle({ ok, onToggle }: { readonly ok: boolean; readonly onToggle: () => void }) {
  return (
    <button
      // B645 d02l: «Верно» — контурная кнопка с галочкой, без заливки, как в макете.
      className="btn is-sm kp-okb"
      type="button"
      aria-pressed={ok}
      onClick={onToggle}
    >
      {ok ? <Icon name="check" /> : null}
      {t({ id: 'diary.correct', message: 'Верно' })}
    </button>
  );
}

function TitleCell(props: {
  readonly name: string;
  readonly value: string;
  readonly error?: string;
  readonly onChange: (value: string) => void;
}) {
  return (
    <td data-l={t('Показатель')}>
      <TextCell
        label={t('Показатель: {name}', { name: props.name })}
        value={props.value}
        chars={props.value.length}
        max={240}
        onChange={props.onChange}
      />
      {props.error ? (
        <p className="va-err" role="alert">
          {props.error}
        </p>
      ) : null}
    </td>
  );
}

function WeightCell(props: {
  readonly name: string;
  readonly value: string;
  readonly onChange: (value: string) => void;
}) {
  return (
    <td data-l={t('Важность')}>
      <span className="kp-pct">
        <TextCell
          className="kp-w"
          label={t('Важность, %: {name}', { name: props.name })}
          value={props.value}
          chars={Math.max(props.value.length, 2)}
          max={6}
          onChange={props.onChange}
        />
        <span className="kp-pct-sign" aria-hidden="true">
          %
        </span>
      </span>
    </td>
  );
}

function KpiRow({ row, error, onChange }: RowProps) {
  const name = row.title || t('показатель');
  const set = (patch: Partial<KpiDraftRow>) => onChange(row.id, patch);
  return (
    <tr className={row.ok ? undefined : 'is-off'}>
      <TitleCell name={name} value={row.title} error={error} onChange={(title) => set({ title })} />
      <td data-l={t({ id: 'diary.target', message: 'Цель' })}>
        <TextCell
          className="kp-t"
          label={t('Цель: {name}', { name })}
          value={row.target}
          chars={Math.max(row.target.length, 4)}
          max={120}
          onChange={(target) => set({ target })}
        />
      </td>
      <td data-l={t({ id: 'diary.period', message: 'Срок' })}>
        <Select
          label={t('Срок: {name}', { name })}
          value={row.horizon}
          options={HORIZON_OPTIONS}
          onChange={(value) => set({ horizon: value as KpiDraftRow['horizon'] })}
        />
      </td>
      <WeightCell name={name} value={row.weight} onChange={(weight) => set({ weight })} />
      <td data-l={t('Кто поставил')}>
        <Select
          label={t('Кто поставил: {name}', { name })}
          value={row.setBy}
          options={SETTER_OPTIONS}
          onChange={(value) => set({ setBy: value as KpiDraftRow['setBy'] })}
        />
      </td>
      <td data-l={t({ id: 'diary.review', message: 'Проверка' })}>
        <OkToggle ok={row.ok} onToggle={() => set({ ok: !row.ok })} />
      </td>
    </tr>
  );
}

interface TableProps {
  readonly rows: readonly KpiDraftRow[];
  readonly errors: Readonly<Record<string, string>>;
  readonly onChange: (id: string, patch: Partial<KpiDraftRow>) => void;
}

/** Таблица проверки d02l: каждая строка правится на месте и отмечается «Верно». */
export function KpiTable({ rows, errors, onChange }: TableProps) {
  return (
    <table className="dn-tbl kp-tbl">
      <caption className="vh">{t('Показатели из KPI')}</caption>
      <thead>
        <tr>
          <th scope="col">{t('Показатель')}</th>
          <th scope="col">{t({ id: 'diary.target', message: 'Цель' })}</th>
          <th scope="col">{t({ id: 'diary.period', message: 'Срок' })}</th>
          <th scope="col">{t('Важность')}</th>
          <th scope="col">{t('Кто поставил')}</th>
          <th scope="col">
            <span className="vh">{t({ id: 'diary.review', message: 'Проверка' })}</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <KpiRow key={row.id} row={row} error={errors[row.id]} onChange={onChange} />
        ))}
      </tbody>
    </table>
  );
}
