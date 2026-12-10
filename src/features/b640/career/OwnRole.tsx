import { useId, useState } from 'react';
import { Button, Icon, ResultLine, RowAction, StatusLine } from '../kit';
import { addOwnRole } from './careerApi';
import { useNarrowScreen } from './useNarrowScreen';

const MIN_LENGTH = 2;
const MAX_LENGTH = 200;

type State = 'closed' | 'open' | 'busy' | 'error' | 'done';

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
      <label htmlFor={id}>Своя роль</label>
      <input
        id={id}
        type="text"
        value={value}
        maxLength={MAX_LENGTH}
        placeholder="Например, руководитель проектного офиса"
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

function OwnRoleOpen({
  row,
  label,
  icon,
  plain,
  narrow,
  onOpen,
}: {
  readonly row?: { readonly title: string; readonly hint: string };
  readonly label: string;
  readonly icon?: 'edit';
  readonly plain: boolean;
  readonly narrow: boolean;
  readonly onOpen: () => void;
}) {
  if (row)
    return (
      <button className="cr-mv-row cr-own" type="button" aria-label={label} onClick={onOpen}>
        <span className="cr-mv-ri">
          <Icon name="edit" />
        </span>
        <span className="cr-mv-rt">
          <span className="cr-mv-t">{row.title}</span>
          <span className="cr-mv-s">{row.hint}</span>
        </span>
        <Icon name="right" className="cr-mv-ch" />
      </button>
    );
  return (
    <button className="btn is-quiet cr-own" type="button" onClick={onOpen}>
      {icon ? <Icon name={icon} /> : narrow && !plain ? <Icon name="plus" /> : null}
      {label}
    </button>
  );
}

async function submitOwnRole(
  title: string,
  setState: (state: State) => void,
  setTitle: (title: string) => void,
  onAdded: () => void,
): Promise<void> {
  setState('busy');
  try {
    await addOwnRole(title);
    setState('done');
    setTitle('');
    onAdded();
  } catch {
    setState('error');
  }
}

/** «Назвать свою роль»: роль кандидата становится ролью поиска. */
export function OwnRole({
  onAdded,
  label = 'Назвать свою роль',
  icon,
  plain = false,
  row,
}: {
  readonly onAdded: () => void;
  readonly label?: string;
  readonly icon?: 'edit';
  /** Без значка «+» на узком экране (макет career#pusto). */
  readonly plain?: boolean;
  /** Строка группы 390: заголовок и подпись (макет career#rol-ne-vybrana); имя кнопки — label. */
  readonly row?: { readonly title: string; readonly hint: string };
}) {
  const [state, setState] = useState<State>('closed');
  const [title, setTitle] = useState('');
  const narrow = useNarrowScreen();
  const valid = title.trim().length >= MIN_LENGTH && title.trim().length <= MAX_LENGTH;
  const add = () => submitOwnRole(title.trim(), setState, setTitle, onAdded);

  if (state === 'closed' || state === 'done') {
    return (
      <>
        {state === 'done' ? <ResultLine text="Роль добавлена в поиск" /> : null}
        <OwnRoleOpen
          row={row}
          label={label}
          icon={icon}
          plain={plain}
          narrow={narrow}
          onOpen={() => setState('open')}
        />
      </>
    );
  }
  return (
    <div className="cc-edit" role="group" aria-label="Добавление роли">
      <TitleField value={title} onChange={setTitle} />
      {state === 'error' ? (
        <StatusLine state="err" text="Роль не добавилась. Название осталось в поле." />
      ) : null}
      <div className="cc-acts">
        <Button icon="plus" busy={state === 'busy'} disabled={!valid} onClick={() => void add()}>
          Добавить роль
        </Button>
        <RowAction neutral onClick={() => setState('closed')}>
          Отменить
        </RowAction>
      </div>
    </div>
  );
}
