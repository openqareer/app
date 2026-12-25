import { t } from '../../../../shared/i18n/t';
import { useState, type FormEvent } from 'react';
import type { ResumeProjectInput } from '../../resume/resumeTypes';
import { Button, Icon, StatusLine } from '../kit';
import { ProjectFields } from './ProjectFields';
import {
  EMPTY_PROJECT_FORM,
  projectFormOf,
  validateProject,
  type ProjectForm,
  type ProjectFormErrors,
} from './projectForm';
import { SaveFailed } from './SaveFailed';
import { useProjectWrites } from './useProjectWrites';

interface Props {
  /** `null` — новый проект. */
  readonly entry: ResumeProjectInput | null;
  readonly onClose: () => void;
}

/** Форма проекта на месте записи: сохранить, отменить, удалить. */
export function ProjectEdit({ entry, onClose }: Props) {
  const [form, setForm] = useState<ProjectForm>(() =>
    entry ? projectFormOf(entry) : EMPTY_PROJECT_FORM,
  );
  const [errors, setErrors] = useState<ProjectFormErrors>({});
  const { busy, saveError, removeError, save, remove } = useProjectWrites(entry, onClose);
  const change = (patch: Partial<ProjectForm>) => {
    setForm((current) => ({ ...current, ...patch }));
    setErrors({});
  };

  function submit(event: FormEvent) {
    event.preventDefault();
    const found = validateProject(form, entry ? projectFormOf(entry) : undefined);
    setErrors(found);
    if (Object.keys(found).length === 0) void save(form);
  }

  return (
    <form
      className="pf-form mx-place mx-edit"
      aria-label={entry ? t('Правка проекта') : t('Новый проект')}
      noValidate
      onSubmit={submit}
    >
      <ProjectFields form={form} errors={errors} onChange={change} />
      {saveError ? <SaveFailed text={saveError} /> : null}
      <div className="mx-place-acts">
        <Button type="submit" busy={busy}>
          {entry ? t('Сохранить проект') : t('Добавить проект')}
        </Button>
        <button className="btn is-quiet" type="button" disabled={busy} onClick={onClose}>
          {t({ id: 'form.cancel', message: 'Отменить' })}
        </button>
      </div>
      {entry ? (
        <div className="pf-del">
          <button
            className="btn is-quiet is-danger"
            type="button"
            disabled={busy}
            onClick={() => void remove()}
          >
            <Icon name="trash" />
            {t('Удалить проект')}
          </button>
          {removeError ? <StatusLine state="err" text={removeError} /> : null}
        </div>
      ) : null}
    </form>
  );
}
