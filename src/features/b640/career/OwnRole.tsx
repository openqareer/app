import { t } from '../../../../shared/i18n/t';
import { useId, useState, type ReactNode } from 'react';
import { Button, Icon, StatusLine, useToast } from '../kit';
import { addOwnRole, removeOwnRole, replaceSearchRole } from './careerApi';
import { pickFailureOf, type PickFailure } from './rolePickFailure';
import { replaceRoleLabel, RoleRefusal } from './RoleRefusal';
import { useNarrowScreen } from './useNarrowScreen';

const MIN_LENGTH = 2;
const MAX_LENGTH = 200;

type State = 'closed' | 'open' | 'busy' | 'error';

function TitleField({
  value,
  onChange,
}: {
  readonly value: string;
  readonly onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <div className="field">
      <label htmlFor={id}>{t('Своя роль')}</label>
      <input
        id={id}
        type="text"
        value={value}
        maxLength={MAX_LENGTH}
        placeholder={t('Например, руководитель проектного офиса')}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

interface TriggerProps {
  /** Подпись макета без значка вместо «Назвать свою роль». */
  readonly label?: string;
  /** Своё содержимое кнопки-строки (390, «Нет вашей роли?»). */
  readonly trigger?: ReactNode;
  readonly triggerClass?: string;
}

type OwnRoleProps = TriggerProps & { readonly onAdded: () => void };

function Trigger(props: TriggerProps & { readonly onOpen: () => void }) {
  const narrow = useNarrowScreen();
  return (
    <button
      className={props.triggerClass ?? 'btn is-quiet cr-own'}
      type="button"
      onClick={props.onOpen}
    >
      {props.trigger ?? (
        <>
          {narrow && !props.label ? <Icon name="plus" /> : null}
          {props.label ?? t('Назвать свою роль')}
        </>
      )}
    </button>
  );
}

/** Тост с «Отменить»: переживает перечтение ролей, при котором форма размонтируется. */
function useAddedToast(onChanged: () => void) {
  const toast = useToast();
  return (title: string) => {
    const undo = async () => {
      try {
        await removeOwnRole(title);
        onChanged();
      } catch {
        toast.show({ text: t('Роль не убралась из поиска. Попробуйте ещё раз.') });
      }
    };
    toast.show({
      text: t('Роль «{title}» добавлена в поиск', { title }),
      undo: { label: t('Отменить'), onUndo: () => void undo() },
    });
  };
}

/** Почему роль не добавилась: отказ тарифа с заменой или общий сбой. */
function AddFailure({
  failure,
  onReplace,
}: {
  readonly failure: PickFailure;
  readonly onReplace: () => void;
}) {
  return failure.kind === 'tariff' ? (
    <RoleRefusal failure={failure} label={replaceRoleLabel()} onReplace={onReplace} />
  ) : (
    <StatusLine state="err" text={t('Роль не добавилась. Название осталось в поле.')} />
  );
}

/** «Назвать свою роль»: роль кандидата становится ролью поиска. */
export function OwnRole({ onAdded, ...closed }: OwnRoleProps) {
  const [state, setState] = useState<State>('closed');
  const [title, setTitle] = useState('');
  const [failure, setFailure] = useState<PickFailure | null>(null);
  const trimmed = title.trim();
  const valid = trimmed.length >= MIN_LENGTH && trimmed.length <= MAX_LENGTH;
  const announce = useAddedToast(onAdded);

  const rename = (value: string) => {
    setTitle(value);
    setState('open');
  };

  const save = async (write: (title: string) => Promise<void>, done?: (title: string) => void) => {
    setState('busy');
    try {
      await write(trimmed);
      setState('closed');
      setTitle('');
      done?.(trimmed);
      onAdded();
    } catch (error) {
      setFailure(pickFailureOf(error));
      setState('error');
    }
  };

  if (state === 'closed') {
    return <Trigger {...closed} onOpen={() => setState('open')} />;
  }
  return (
    <div className="cc-edit" role="group" aria-label={t('Добавление роли')}>
      <TitleField value={title} onChange={rename} />
      {state === 'error' && failure ? (
        <AddFailure failure={failure} onReplace={() => void save(replaceSearchRole)} />
      ) : null}
      <div className="cc-acts">
        <Button
          busy={state === 'busy'}
          disabled={!valid}
          onClick={() => void save(addOwnRole, announce)}
        >
          {t('Добавить роль')}
        </Button>
        <Button variant="quiet" onClick={() => setState('closed')}>
          {t('Отменить')}
        </Button>
      </div>
    </div>
  );
}
