import { t } from '../../../../shared/i18n/t';
import { useState, type FormEvent } from 'react';
import { createApplicationInterview } from '../../applications/applicationsApi';
import { useMockupLayout } from '../companies/useMockupLayout';
import { Button, Icon, StatusLine } from '../kit';
import { buildNodePath } from '../routes';
import { useShell } from '../shell/ShellContext';
import { parseWhen, whenExample } from './model/whenModel';

function WhenField(props: {
  readonly value: string;
  readonly error: string | null;
  readonly onChange: (value: string) => void;
}) {
  return (
    <div className="pf-f iw-f">
      <label htmlFor="iw-when">{t('Дата и время')}</label>
      <input
        id="iw-when"
        type="text"
        inputMode="numeric"
        placeholder={t('Например, {example}', { example: whenExample() })}
        value={props.value}
        aria-invalid={props.error ? true : undefined}
        aria-describedby={props.error ? 'iw-err' : undefined}
        onChange={(event) => props.onChange(event.currentTarget.value)}
      />
      {props.error ? (
        <small className="is-err iv-date-err" id="iw-err">
          <Icon name="warn" />
          {props.error}
        </small>
      ) : null}
    </div>
  );
}

const FORMAT_MAX = 120;

function FormatField(props: {
  readonly value: string;
  readonly onChange: (value: string) => void;
}) {
  // 390: длинный пример обрезается полем, в макете он короткий.
  const narrow = useMockupLayout();
  return (
    <div className="pf-f iw-f">
      <label htmlFor="iw-format">
        {t('Формат')}<span className="dim"> {t('· необязательно')}</span>
      </label>
      <input
        id="iw-format"
        type="text"
        placeholder={
          narrow ? t('Например, видеозвонок') : t('Например, видеозвонок с техническим директором')
        }
        maxLength={FORMAT_MAX}
        value={props.value}
        onChange={(event) => props.onChange(event.currentTarget.value)}
      />
    </div>
  );
}

/** «Когда интервью?» (I1d): интервью ещё не записано — дата заводит его и открывает подготовку. */
export function WhenForm(props: { readonly responseId: string; readonly onCreated: () => void }) {
  const { navigate } = useShell();
  const [value, setValue] = useState('');
  const [format, setFormat] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<'idle' | 'saving' | 'failed'>('idle');
  /** `held` — «Интервью уже было»: прошедшая дата, сразу на разбор (B817). */
  async function save(mode: 'upcoming' | 'held') {
    const when = parseWhen(value, new Date(), mode);
    setError(when.ok ? null : when.error);
    if (!when.ok) return;
    setState('saving');
    try {
      await createApplicationInterview(props.responseId, {
        round: 1,
        scheduledAt: when.iso,
        format: format.trim() || null,
      });
      if (mode === 'held') navigate(buildNodePath('i04', { responseId: props.responseId }));
      else props.onCreated();
    } catch {
      setState('failed');
    }
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    void save('upcoming');
  }
  return (
    <form className="lead col-wide iw-lead" aria-labelledby="iw-t" noValidate onSubmit={submit}>
      <h2 className="lead-title" id="iw-t">
        {t('Когда интервью?')}
      </h2>
      <WhenField value={value} error={error} onChange={setValue} />
      <FormatField value={format} onChange={setFormat} />
      {state === 'failed' ? (
        <StatusLine state="err" text={t('Интервью не записалось. Попробуйте ещё раз.')} />
      ) : null}
      <div className="actions">
        <Button type="submit" variant="primary" disabled={state === 'saving'}>
          <Icon name="compass" />
          {t('Готовиться')}
        </Button>
        <Button type="button" disabled={state === 'saving'} onClick={() => void save('held')}>
          {t('Интервью уже было')}
        </Button>
      </div>
    </form>
  );
}
