import { t } from '../../../../shared/i18n/t';
import type { ReactNode } from 'react';
import { Icon } from '../kit';
import { MonthField } from './MonthField';
import type { ProjectForm, ProjectFormErrors } from './projectForm';
import './my-experience-sheets.css';

interface FieldProps {
  readonly id: string;
  readonly label: string;
  readonly error?: string;
  readonly children: ReactNode;
}

function Field({ id, label, error, children }: FieldProps) {
  return (
    <div className="pf-f">
      <label htmlFor={id}>{label}</label>
      {children}
      {error ? (
        <small className="is-err" id={`${id}-e`}>
          <Icon name="warn" />
          {error}
        </small>
      ) : null}
    </div>
  );
}

interface Props {
  readonly form: ProjectForm;
  readonly errors: ProjectFormErrors;
  readonly onChange: (patch: Partial<ProjectForm>) => void;
}

const invalid = (error: string | undefined, id: string) =>
  error ? { 'aria-invalid': true, 'aria-describedby': `${id}-e` } : {};

function ProjectPeriod({ form, errors, onChange }: Props) {
  const error = errors.period;
  const describedBy = error ? 'pr-pe' : undefined;
  return (
    <fieldset className="pf-dates">
      <legend>{t('Период проекта')}</legend>
      <div className="pf-per">
        <MonthField
          id="pr1"
          label={t('Начало')}
          value={form.start}
          invalid={Boolean(error)}
          describedBy={describedBy}
          onChange={(start) => onChange({ start })}
        />
        <MonthField
          id="pr2"
          label={t('Окончание')}
          value={form.current ? '' : form.end}
          disabled={form.current}
          invalid={Boolean(error)}
          describedBy={describedBy}
          onChange={(end) => onChange({ end })}
        />
        {error ? (
          <small className="is-err pf-per-err" id="pr-pe">
            <Icon name="warn" />
            {error}
          </small>
        ) : null}
        <div className="pf-sw">
          <label htmlFor="pr-now">{t('Проект идёт сейчас')}</label>
          <input
            className="sw"
            id="pr-now"
            type="checkbox"
            role="switch"
            checked={form.current}
            onChange={(event) => onChange({ current: event.target.checked })}
          />
        </div>
      </div>
    </fieldset>
  );
}

/** Поля формы проекта. */
export function ProjectFields(props: Props) {
  const { form, errors, onChange } = props;
  return (
    <>
      <Field id="pr-name" label={t('Название')} error={errors.name}>
        <input
          id="pr-name"
          type="text"
          maxLength={300}
          value={form.name}
          {...invalid(errors.name, 'pr-name')}
          onChange={(event) => onChange({ name: event.target.value })}
        />
      </Field>
      <Field id="pr-org" label={t('Компания или заказчик')}>
        <input
          id="pr-org"
          type="text"
          maxLength={300}
          value={form.employer}
          onChange={(event) => onChange({ employer: event.target.value })}
        />
      </Field>
      <ProjectPeriod {...props} />
      <Field id="pr-text" label={t('Что сделали')}>
        <textarea
          id="pr-text"
          rows={4}
          maxLength={5000}
          value={form.description}
          onChange={(event) => onChange({ description: event.target.value })}
        />
      </Field>
      <Field id="pr-url" label={t('Ссылка')} error={errors.url}>
        <input
          id="pr-url"
          type="text"
          inputMode="url"
          maxLength={2000}
          value={form.url}
          {...invalid(errors.url, 'pr-url')}
          onChange={(event) => onChange({ url: event.target.value })}
        />
      </Field>
    </>
  );
}
