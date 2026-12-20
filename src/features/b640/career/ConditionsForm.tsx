import { t } from '../../../../shared/i18n/t';
import { useEffect, useId, useRef, useState } from 'react';
import type { SearchConditionsDraft } from '../../career-map/careerScreenTypes';
import { Icon, Link } from '../kit';
import { useNarrowScreen } from './useNarrowScreen';
import { buildNodePath } from '../routes';
import { useConditionFacets } from './conditionFacets';
import { formatSalaryInput, parseSalary, salaryHint } from './conditionsModel';
import { createWhere, isRemoteOn } from './conditionsPlaces';
import { ConditionsError, ConditionsToast } from './ConditionsStates';
import { ConditionsStop } from './ConditionsStop';
import { ConditionsWhere } from './ConditionsWhere';
import { useToggleList } from './ToggleChecks';

const FORMATS = [
  ['office', t('В офисе')],
  ['hybrid', t('Гибрид')],
] as const;

function SalaryField(props: {
  readonly salary: string;
  readonly error: string | null;
  readonly withoutSalary: boolean;
  readonly onSalary: (value: string) => void;
  readonly onWithout: (value: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="cc-money">
      <label htmlFor={id}>{t('Деньги от, ₽ в месяц на руки')}</label>
      <input
        id={id}
        className="cc-input"
        type="text"
        inputMode="numeric"
        value={props.salary}
        placeholder={t('Не указано')}
        aria-invalid={props.error ? true : undefined}
        aria-describedby={props.error ? `${id}-err` : undefined}
        onChange={(event) => props.onSalary(event.target.value)}
      />
      {props.error ? (
        <p className="cc-ferr" id={`${id}-err`} role="alert">
          <Icon name="warn" />
          {props.error}
        </p>
      ) : null}
      <label className="cc-sw">
        <input
          type="checkbox"
          role="switch"
          checked={props.withoutSalary}
          onChange={(event) => props.onWithout(event.target.checked)}
        />
        {t('Показывать вакансии без зарплаты')}
      </label>
    </div>
  );
}

type Format = SearchConditionsDraft['format'];

function FormatField(props: {
  readonly format: Format;
  readonly onChange: (next: Format) => void;
}) {
  const { format } = props;
  return (
    <fieldset className="cc-format">
      <legend>{t('Формат')}</legend>
      <div className="chips">
        {FORMATS.map(([kind, label]) => (
          <button
            className="chip"
            type="button"
            key={kind}
            aria-pressed={format[kind]}
            onClick={() => props.onChange({ ...format, [kind]: !format[kind] })}
          >
            {format[kind] ? <Icon name="check" /> : null}
            {label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

interface FormProps {
  readonly value: SearchConditionsDraft;
  readonly busy: boolean;
  readonly failed: boolean;
  readonly saved: boolean;
  /** «Вернуть прежнее» не записалось: «Повторить» повторяет отмену. */
  readonly undoFailed?: boolean;
  readonly onSave: (next: SearchConditionsDraft) => void;
  readonly onUndo: () => void;
}

/** Черновик формы: места, деньги, формат, стоп-лист; `submit` проверяет сумму и отдаёт итог. */
function useConditionsDraft({ value, onSave }: FormProps) {
  const [where, setWhere] = useState(() =>
    createWhere(value.geography.selected, value.format.remote, value.geography.relocationHelpOnly),
  );
  const stop = useToggleList(value.stopList.map((company) => company.name));
  const [salary, setSalary] = useState(formatSalaryInput(value.salaryFrom.amountRubles));
  const [withoutSalary, setWithoutSalary] = useState(value.salaryFrom.showWithoutSalary);
  const [format, setFormat] = useState(value.format);
  const [error, setError] = useState<string | null>(null);
  const submit = () => {
    const parsed = parseSalary(salary);
    if (!parsed.ok) {
      setError(salaryHint(parsed.error));
      return;
    }
    setError(null);
    const kept = new Map(value.stopList.map((company) => [company.name, company]));
    onSave({
      geography: {
        ...value.geography,
        selected: where.locations,
        relocationHelpOnly: where.relocationHelpOnly,
      },
      salaryFrom: { amountRubles: parsed.value, showWithoutSalary: withoutSalary },
      format: { ...format, remote: isRemoteOn(where) },
      stopList: stop.checked.map(
        (name) => kept.get(name) ?? { id: name, name, origin: 'manual' as const },
      ),
    });
  };
  return {
    where,
    setWhere,
    stop,
    salary,
    setSalary,
    withoutSalary,
    setWithoutSalary,
    format,
    setFormat,
    error,
    submit,
  };
}

function SaveError({ onRetry }: { readonly onRetry: () => void }) {
  const box = useRef<HTMLDivElement>(null);
  // Кнопка сохранения закреплена: сбой не должен остаться за краем экрана.
  useEffect(() => box.current?.scrollIntoView?.({ block: 'center' }), []);
  return (
    <div ref={box}>
      <ConditionsError text={t('Не сохранилось.')} onRetry={onRetry} />
    </div>
  );
}

function Failure(props: FormProps & { readonly onResubmit: () => void }) {
  if (!props.failed && !props.undoFailed) return null;
  return <SaveError onRetry={props.undoFailed ? props.onUndo : props.onResubmit} />;
}

function SaveRow({ narrow, busy }: { readonly narrow: boolean; readonly busy: boolean }) {
  const save = (
    <button
      className={narrow ? 'btn is-primary cc-save' : 'btn is-primary'}
      type="submit"
      disabled={busy}
      aria-busy={busy || undefined}
    >
      {t('Сохранить условия')}
    </button>
  );
  if (narrow) return save;
  return (
    <div className="cr-form-act cc-act">
      {save}
      <Link className="btn is-quiet" to={buildNodePath('s09')}>
        {t('Отменить')}
      </Link>
    </div>
  );
}

type Draft = ReturnType<typeof useConditionsDraft>;

function Fields(props: { readonly draft: Draft; readonly narrow: boolean }) {
  const { draft, narrow } = props;
  const facets = useConditionFacets();
  return (
    <>
      <h2 className="cc-title" id="ccf-title">
        {t('Условия поиска')}
      </h2>
      {narrow ? null : (
        <p className="cc-n">
          {t('Увидите только вакансии, которые подходят вам по деньгам, городу и формату.')}
        </p>
      )}
      <ConditionsWhere where={draft.where} facets={facets} onChange={draft.setWhere} />
      <SalaryField
        salary={draft.salary}
        error={draft.error}
        withoutSalary={draft.withoutSalary}
        onSalary={draft.setSalary}
        onWithout={draft.setWithoutSalary}
      />
      <FormatField format={draft.format} onChange={draft.setFormat} />
    </>
  );
}

/** c10 (макет career-conditions#usloviya): все условия одной формой; на 390 «Сохранить условия» над таб-баром. */
export function ConditionsForm(props: FormProps) {
  const draft = useConditionsDraft(props);
  const narrow = useNarrowScreen();
  const tail = (
    <>
      <Failure {...props} onResubmit={draft.submit} />
      <SaveRow narrow={narrow} busy={props.busy} />
    </>
  );
  return (
    <div className={narrow ? 'cr-mob cc-m' : 'cc-m cc-d'}>
      {narrow ? null : (
        <Link className="cc-crumb" to={buildNodePath('s09')}>
          <Icon name="left" />
          {t('Карьера')}
        </Link>
      )}
      <form
        aria-labelledby="ccf-title"
        onSubmit={(event) => {
          event.preventDefault();
          draft.submit();
        }}
      >
        <div className="cc-form">
          <Fields draft={draft} narrow={narrow} />
          {narrow ? (
            <Link className="btn is-quiet cc-cancel" to={buildNodePath('s09')}>
              {t('Отменить')}
            </Link>
          ) : (
            tail
          )}
        </div>
        <ConditionsStop stop={draft.stop} />
        {narrow ? tail : null}
      </form>
      {props.saved ? <ConditionsToast onUndo={props.onUndo} /> : null}
    </div>
  );
}
