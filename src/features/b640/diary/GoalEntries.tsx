import { t } from '../../../../shared/i18n/t';
import { Button } from '../kit/Button';
import { StatusLine } from '../kit/ResultLine';
import { EntryItem, type GoalOption } from './EntryItem';
import { RetryButton } from './parts';
import { useEntries } from './useEntries';
import { useRemoveEntry } from './useRemoveEntry';

/** «Записи по цели»: записи ленты, привязанные к цели; правка и удаление на месте. */
export function GoalEntries({ goal }: { readonly goal: GoalOption }) {
  const goalId = goal.id;
  const feed = useEntries(null, goalId);
  const remove = useRemoveEntry(feed);
  const { state } = feed;
  if (state.state === 'loading') return <StatusLine state="wait" text={t('Загружаем записи')} />;
  if (state.state === 'error') {
    return (
      <StatusLine
        state="err"
        text={t('Записи не загрузились')}
        action={<RetryButton onClick={feed.retry} />}
      />
    );
  }
  if (state.feed.items.length === 0) return null;
  return (
    <section className="gt-sec" aria-labelledby="ga-e">
      <h2 className="gt-sec-h" id="ga-e">
        {t('Записи по цели · {count}', {
          count: `${state.feed.items.length}${state.feed.nextCursor ? '+' : ''}`,
        })}
      </h2>
      <ul className="dn-list">
        {state.feed.items.map((entry) => (
          <EntryItem
            key={entry.id}
            entry={entry}
            goals={[goal]}
            showGoal={false}
            onSaved={feed.put}
            onDelete={remove}
          />
        ))}
      </ul>
      {state.feed.nextCursor ? (
        <div className="vl-foot ct-foot">
          <Button icon="down" busy={state.loadingMore} onClick={feed.loadMore}>
            <span>{t('Показать ещё')}</span>
          </Button>
        </div>
      ) : null}
    </section>
  );
}
