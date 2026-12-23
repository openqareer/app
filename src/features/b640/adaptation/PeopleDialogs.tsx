import { t } from '../../../../shared/i18n/t';
import { useState } from 'react';
import {
  PEOPLE_CADENCES,
  type CareerDiaryPeopleCadence,
  type CareerDiaryPersonInput,
  type CareerDiaryPersonView,
} from '../../../../shared/careerDiaryPeople';
import { Button } from '../kit/Button';
import { Dialog } from '../kit/Dialog';
import { StatusLine } from '../kit/ResultLine';
import { Field } from './StartPlan';

export const CADENCE: Readonly<Record<CareerDiaryPeopleCadence, string>> = {
  weekly: t('раз в неделю'),
  biweekly: t('раз в 2 недели'),
  monthly: t('раз в месяц'),
  on_demand: t('по запросу'),
};
const GROUPS = [t('Руководитель'), t('Команда'), t('Соседние команды')];
const BLANK: CareerDiaryPersonInput = { name: '', role: '', group: t('Команда'), cadence: 'biweekly', headcount: 1, lastMetOn: null };

/** Ожидание, ошибка и закрытие окна вокруг сохранения. */
function useSave(onClose: () => void) {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function run(action: () => Promise<void>) {
    setBusy(true);
    setFailed(false);
    try {
      await action();
      onClose();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }
  return { busy, failed, run };
}

function CadenceSelect({ value, onChange }: { readonly value: CareerDiaryPeopleCadence; readonly onChange: (value: CareerDiaryPeopleCadence) => void }) {
  return (
    <div className="gb-f">
      <label htmlFor="pp-cadence">{t('Как часто встречаться')}</label>
      <select id="pp-cadence" value={value} onChange={(event) => onChange(event.currentTarget.value as CareerDiaryPeopleCadence)}>
        {PEOPLE_CADENCES.map((cadence) => (
          <option key={cadence} value={cadence}>{CADENCE[cadence]}</option>
        ))}
      </select>
    </div>
  );
}

function PersonFields({ draft, set, groups, error }: {
  readonly draft: CareerDiaryPersonInput;
  readonly set: (patch: Partial<CareerDiaryPersonInput>) => void;
  readonly groups: readonly string[];
  readonly error?: string;
}) {
  return (
    <>
      <Field id="pp-name" label={t('Имя')} value={draft.name} placeholder={t('Например: Илья')} error={error} onChange={(name) => set({ name })} />
      <Field id="pp-role" label={t('Роль')} value={draft.role} placeholder={t('Например: ведущий разработчик')} onChange={(role) => set({ role })} />
      <div className="gb-f">
        <label htmlFor="pp-group">{t('Группа')}</label>
        <input id="pp-group" list="pp-groups" maxLength={80} value={draft.group} onChange={(event) => set({ group: event.currentTarget.value })} />
        <datalist id="pp-groups">
          {[...new Set([...GROUPS, ...groups])].map((group) => <option key={group} value={group} />)}
        </datalist>
      </div>
      <CadenceSelect value={draft.cadence} onChange={(cadence) => set({ cadence })} />
      <Field id="pp-count" label={t('Сколько человек')} value={String(draft.headcount)} onChange={(value) => set({ headcount: Math.max(1, Math.min(500, Number(value.replace(/\D/gu, '')) || 1)) })} />
      <Field id="pp-met" label={t('Последняя встреча')} type="date" value={draft.lastMetOn ?? ''} onChange={(value) => set({ lastMetOn: value || null })} />
    </>
  );
}

function inputOf(person: CareerDiaryPersonView | null): CareerDiaryPersonInput {
  if (!person) return BLANK;
  const { name, role, group, cadence, headcount, lastMetOn } = person;
  return { name, role, group, cadence, headcount, lastMetOn };
}

/** Добавить или изменить человека; у изменения — удаление с подтверждением. */
export function PersonDialog({ person, groups, onClose, onSave, onRemove }: {
  readonly person: CareerDiaryPersonView | null;
  readonly groups: readonly string[];
  readonly onClose: () => void;
  readonly onSave: (input: CareerDiaryPersonInput) => Promise<void>;
  readonly onRemove: (() => Promise<void>) | null;
}) {
  const [draft, setDraft] = useState(() => inputOf(person));
  const [error, setError] = useState<string | undefined>();
  const [confirm, setConfirm] = useState(false);
  const { busy, failed, run } = useSave(onClose);
  const set = (patch: Partial<CareerDiaryPersonInput>) => setDraft({ ...draft, ...patch });
  function save() {
    const named = draft.headcount > 1 || draft.name.trim() || draft.role.trim();
    setError(named ? undefined : t('Напишите имя или роль'));
    if (named && draft.group.trim()) void run(() => onSave({ ...draft, group: draft.group.trim() }));
  }
  const footer = confirm && onRemove ? (
    <>
      <Button variant="primary" icon="trash" busy={busy} onClick={() => void run(onRemove)}>{t('Удалить')}</Button>
      <Button onClick={() => setConfirm(false)}>{t('Отмена')}</Button>
    </>
  ) : (
    <>
      <Button variant="primary" icon="check" busy={busy} onClick={save}>{t('Сохранить')}</Button>
      {onRemove ? <Button icon="trash" onClick={() => setConfirm(true)}>{t('Удалить')}</Button> : <Button onClick={onClose}>{t('Отмена')}</Button>}
    </>
  );
  return (
    <Dialog open onClose={onClose} title={person ? t('Человек на карте') : t('Новый человек')} footer={footer}>
      {confirm ? <p>{t('Удалить с карты? Назначенная встреча уйдёт из плана.')}</p> : <PersonFields draft={draft} set={set} groups={groups} error={error} />}
      {failed ? <StatusLine state="err" text={t('Не сохранилось, попробуйте ещё раз')} /> : null}
    </Dialog>
  );
}

export function personName(person: CareerDiaryPersonView): string {
  return person.name || person.role || t('Ещё {count, plural, one {# человек} few {# человека} many {# человек} other {# человека}}', { count: person.headcount });
}

/** «Назначить встречу»: кому и когда; встреча попадает в план. */
export function MeetingDialog({ people, chosen, onClose, onSave }: {
  readonly people: readonly CareerDiaryPersonView[];
  readonly chosen: string | null;
  readonly onClose: () => void;
  readonly onSave: (personId: string, date: string, topic: string) => Promise<void>;
}) {
  const [personId, setPersonId] = useState(chosen ?? people[0]?.id ?? '');
  const meeting = people.find((person) => person.id === chosen)?.meeting;
  const [date, setDate] = useState(meeting?.date ?? '');
  const [topic, setTopic] = useState(meeting?.topic ?? '');
  const [error, setError] = useState<string | undefined>();
  const { busy, failed, run } = useSave(onClose);
  function save() {
    setError(date ? undefined : t('Укажите день'));
    if (date && personId) void run(() => onSave(personId, date, topic));
  }
  const footer = (
    <>
      <Button variant="primary" icon="calendar" busy={busy} onClick={save}>{t('Назначить')}</Button>
      <Button onClick={onClose}>{t('Отмена')}</Button>
    </>
  );
  return (
    <Dialog open onClose={onClose} title={t('Назначить встречу')} footer={footer}>
      <div className="gb-f">
        <label htmlFor="mt-person">{t('С кем')}</label>
        <select id="mt-person" value={personId} onChange={(event) => setPersonId(event.currentTarget.value)}>
          {people.map((person) => <option key={person.id} value={person.id}>{personName(person)}</option>)}
        </select>
      </div>
      <Field id="mt-date" label={t('Когда')} type="date" value={date} error={error} onChange={setDate} />
      <Field id="mt-topic" label={t('Тема')} value={topic} placeholder={t('Например: цели года')} onChange={setTopic} />
      {failed ? <StatusLine state="err" text={t('Встреча не назначилась, попробуйте ещё раз')} /> : null}
    </Dialog>
  );
}
