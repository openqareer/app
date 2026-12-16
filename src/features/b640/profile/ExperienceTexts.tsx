import { t } from '../../../../shared/i18n/t';
import { FieldError } from './ExperienceFields';
import {
  RESULT_MAX_LENGTH,
  type ExperienceForm,
  type ExperienceFormErrors,
  type ResultRow,
} from './experienceForm';

interface TextsProps {
  readonly form: ExperienceForm;
  readonly onChange: (patch: Partial<ExperienceForm>) => void;
}

const DESCRIPTION_ROWS = 3;
const RESULTS_ROWS = 2;

/** «Что делали»: описание места работы. */
export function DescriptionField({
  form,
  errors,
  onChange,
}: TextsProps & { readonly errors: ExperienceFormErrors }) {
  if (form.description === null) return null;
  return (
    <div className="pf-f">
      <label htmlFor="wk">{t('Что делали')}</label>
      <textarea
        id="wk"
        rows={DESCRIPTION_ROWS}
        aria-invalid={errors.description ? true : undefined}
        aria-describedby={errors.description ? 'wk-e' : undefined}
        value={form.description}
        onChange={(event) => onChange({ description: event.target.value })}
      />
      <FieldError id="wk-e" text={errors.description} />
    </div>
  );
}

/** Строки поля → результаты: строка i сохраняет ключ и память прежней строки i, лишние убираются. */
export function resultsFromText(
  text: string,
  current: readonly ResultRow[],
  removed: readonly string[],
): Pick<ExperienceForm, 'results' | 'removed'> {
  const lines = text.split('\n').map((line) => line.slice(0, RESULT_MAX_LENGTH));
  const results = lines.map((line, index) => {
    const row = current[index];
    return row ? { ...row, text: line } : { key: crypto.randomUUID(), memoryId: null, text: line };
  });
  const dropped = current
    .slice(lines.length)
    .flatMap((row) => (row.memoryId ? [row.memoryId] : []));
  return { results, removed: dropped.length > 0 ? [...removed, ...dropped] : removed };
}

/** «Результаты»: одно поле, строка — результат (макет g09); хранится по-прежнему списком. */
export function ResultsField({ form, onChange }: TextsProps) {
  return (
    <div className="pf-f pf-res">
      <label htmlFor="rs">{t('Результаты')}</label>
      <textarea
        id="rs"
        rows={RESULTS_ROWS}
        value={form.results.map((row) => row.text).join('\n')}
        placeholder={t('Например: план продаж 112 %')}
        onChange={(event) =>
          onChange(resultsFromText(event.target.value, form.results, form.removed))
        }
      />
    </div>
  );
}
