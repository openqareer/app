import { t } from '../../../../shared/i18n/t';
import { useState } from 'react';
import type { ResumeDraft } from '../../resume/resumeTypes';
import { Icon } from '../kit';
import { recordRows, splitVisible, type RecordRow } from './profileModel';
import { ProjectEdit } from './ProjectEdit';
import { useReturnFocus } from './useReturnFocus';

const VISIBLE = 3;
/** Ключ формы нового проекта; у записей ключи вида `project-…` и импортные. */
const NEW = '';

interface RowProps {
  readonly row: RecordRow;
  readonly list: boolean;
  readonly onEdit: () => void;
}

function Row({ row, list, onEdit }: RowProps) {
  const pencil = (
    <button
      className={list ? 'row-act' : 'ib'}
      data-opens={row.id}
      type="button"
      aria-label={t('Изменить: {title}', { title: row.title })}
      onClick={onEdit}
    >
      <Icon name="edit" />
    </button>
  );
  if (list) {
    return (
      <li className="rec prec">
        <span className="rec-text">
          <b>{row.title}</b>
          {row.sub ? <small>{row.sub}</small> : null}
        </span>
        {pencil}
      </li>
    );
  }
  return (
    <div className="entry">
      <div className="grow">
        <b>{row.title}</b>
        {row.sub}
      </div>
      {pencil}
    </div>
  );
}

interface Props {
  readonly draft: ResumeDraft;
  /** 390: строки списком, как в остальных разделах профиля. */
  readonly list: boolean;
}

/** «Проекты»: список, правка на месте, добавление и удаление. */
export function ProjectsBlock({ draft, list }: Props) {
  const [editing, setEditing] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const box = useReturnFocus<HTMLDivElement>(editing);
  const rows = recordRows(draft).projects;
  const { shown, rest } = splitVisible(rows, all || editing !== null ? rows.length : VISIBLE);
  // Сохранение, дошедшее после перехода к другой записи, чужую форму не закрывает.
  const closeOf = (id: string) => () => setEditing((now) => (now === id ? null : now));
  const Items = list ? 'ul' : 'div';

  return (
    <div ref={box} className={list ? undefined : 'entries'}>
      {rows.length === 0 && editing !== NEW ? (
        <p className="rec">
          <span className="rec-text dim">{t('Не указано')}</span>
        </p>
      ) : null}
      <Items className={list ? 'psec-list' : 'entries'}>
        {shown.map((row) => {
          const entry = draft.projects?.find((item) => item.id === row.id);
          if (row.id !== editing || !entry) {
            return <Row key={row.id} row={row} list={list} onEdit={() => setEditing(row.id)} />;
          }
          const Holder = list ? 'li' : 'div';
          return (
            <Holder key={row.id}>
              <ProjectEdit entry={entry} onClose={closeOf(row.id)} />
            </Holder>
          );
        })}
      </Items>
      {rest.length > 0 ? (
        <button type="button" className="btn is-quiet" onClick={() => setAll(true)}>
          {t('Показать ещё {count}', { count: rest.length })}
        </button>
      ) : null}
      {editing === NEW ? (
        <ProjectEdit entry={null} onClose={closeOf(NEW)} />
      ) : (
        <button
          data-opens={NEW}
          type="button"
          className={list ? 'pf-m-link' : 'btn is-quiet'}
          onClick={() => setEditing(NEW)}
        >
          <Icon name="plus" />
          {t('Добавить проект')}
        </button>
      )}
    </div>
  );
}
