import { t } from '../../../../../shared/i18n/t';
import type { ProfileActionItem, ProfileHistoryItem } from '../../../resume/profileHistoryApi';
import { Icon, Link, StatusLine } from '../../kit';
import { buildNodePath } from '../../routes';
import { rowOf, type HistoryRow } from '../historyModel';
import { PackageHistoryList } from '../PackageHistoryList';
import { useRowAction } from '../useRowAction';

export function ActionRow({ item }: { readonly item: ProfileActionItem }) {
  const to =
    item.target.kind === 'application'
      ? buildNodePath('o02', { responseId: item.target.applicationId })
      : buildNodePath('s01');
  return (
    <li className="hx-w-ed is-act">
      <span className="f">OpenQareer</span>
      <span className="ch">{item.text}</span>
      <Link className="btn is-quiet" to={to} aria-label={t('Открыть: {title}', { title: item.text })}>
        {t('Открыть')}
      </Link>
    </li>
  );
}

function Change({ entry, row }: { readonly entry: ProfileHistoryItem; readonly row: HistoryRow }) {
  const added = !entry.previousText.trim();
  const undone = row.reverted ? <span role="status"> · {t('отменено')}</span> : null;
  if (added && entry.section === 'skills') {
    return (
      <span className="ch">
        {t('новый навык')} <ins>{row.now}</ins>
        {undone}
      </span>
    );
  }
  return (
    <span className="ch">
      <del>{added ? t('не указано') : row.was}</del> → <ins>{row.now}</ins>
      {undone}
    </span>
  );
}

/** B930, k11i: рассказ об опыте — одна правка, под ней по строке на раздел профиля. */
function PackageChange({ entry, row }: { readonly entry: ProfileHistoryItem; readonly row: HistoryRow }) {
  return (
    <details className="ch hx-w-pack" open>
      <summary className="f">
        <span>
          {row.what} · {row.now}
          {row.reverted ? <span role="status"> · {t('отменено')}</span> : null}
        </span>
        <Icon name="down" />
      </summary>
      <PackageHistoryList lines={entry.packageLines ?? []} />
    </details>
  );
}

interface EditRowProps {
  readonly entry: ProfileHistoryItem;
  readonly day: string;
  readonly onChanged: (id: string, reverted: boolean) => void;
}

export function EditRow({ entry, day, onChanged }: EditRowProps) {
  const row = rowOf(entry);
  const { state, revert, reapply } = useRowAction(row, (id) => onChanged(id, !row.reverted));
  const label = row.reverted ? t('Вернуть') : t('Отменить');
  const offered = row.reverted ? row.reappliable : row.revertable;
  return (
    <li className={row.reverted ? 'hx-w-ed is-undone' : 'hx-w-ed'}>
      {entry.packageLines ? (
        <PackageChange entry={entry} row={row} />
      ) : (
        <>
          <span className="f">{row.what}</span>
          <Change entry={entry} row={row} />
        </>
      )}
      {offered ? (
        <button
          className="btn is-quiet"
          type="button"
          disabled={state === 'busy'}
          aria-busy={state === 'busy' || undefined}
          aria-label={`${label}: ${row.what}, ${day}`}
          onClick={row.reverted ? reapply : revert}
        >
          {label}
        </button>
      ) : null}
      {typeof state === 'object' ? <StatusLine state="err" text={state.error} /> : null}
    </li>
  );
}
