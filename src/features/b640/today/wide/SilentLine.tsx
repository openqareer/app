import { useState, type ReactNode } from 'react';
import { t } from '../../../../../shared/i18n/t';
import { archiveSilentResponses, restoreSilentResponses } from '../../../today/todayApi';
import { Button, StatusLine } from '../../kit';
import { buildNodePath } from '../../routes';
import { Go } from './cards';
import { HideButton, UndoLine, type Dismissals } from './Hideable';
import type { SilentSummary } from './todayCardsModel';

/** Выделяет в переведённой фразе значение: порядок слов у языков разный. */
function withBold(text: string, values: readonly string[]): ReactNode {
  const marks = values.filter(Boolean);
  if (marks.length === 0) return text;
  const escaped = marks.map((value) => value.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&'));
  return text
    .split(new RegExp(`(${escaped.join('|')})`, 'u'))
    .map((part, index) => (index % 2 === 1 ? <b key={index}>{part}</b> : part));
}

function countText(silent: number): string {
  return t('{count, plural, one {# отклик} few {# отклика} many {# откликов} other {# отклика}}', {
    count: silent,
  });
}

function sentence({ silent, remind }: SilentSummary): ReactNode {
  if (silent === 0) {
    const company = remind[0]?.vacancy?.company?.trim() || remind[0]?.vacancy?.title || '';
    return withBold(t('Можно напомнить о себе: {company}', { company }), [company]);
  }
  if (remind.length > 0) {
    return withBold(
      t('Без ответа {silent} · можно напомнить {remind}', { silent, remind: remind.length }),
      [String(silent), String(remind.length)],
    );
  }
  const count = countText(silent);
  return withBold(t('{count} без ответа дольше двух недель', { count }), [count]);
}

function useArchive(onChanged: () => void) {
  const [archived, setArchived] = useState<readonly string[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const run = (work: Promise<readonly string[] | null>) => {
    setBusy(true);
    setFailed(false);
    work
      .then((next) => {
        setArchived(next);
        onChanged();
      })
      .catch(() => setFailed(true))
      .finally(() => setBusy(false));
  };
  return {
    archived,
    busy,
    failed,
    archive: () => run(archiveSilentResponses()),
    restore: (ids: readonly string[]) => run(restoreSilentResponses(ids).then(() => null)),
  };
}

function RemindLink({ summary }: { readonly summary: SilentSummary }) {
  const first = summary.remind[0];
  if (!first) return null;
  return (
    <Go
      kind="line"
      to={buildNodePath('o01c', { responseId: first.id })}
      label={summary.silent === 0 ? t('Открыть') : t('Напомнить')}
    />
  );
}

/** B942: одна строка вместо напоминаний по компаниям. */
export function SilentLine({
  summary,
  dismissals,
  onChanged,
}: {
  readonly summary: SilentSummary | null;
  readonly dismissals: Dismissals;
  readonly onChanged: () => void;
}) {
  const { archived, busy, failed, archive, restore } = useArchive(onChanged);
  if (archived) {
    return (
      <UndoLine
        text={t('В архиве {count}', { count: countText(archived.length) })}
        busy={busy}
        onUndo={() => restore(archived)}
      />
    );
  }
  if (!summary) return null;
  if (dismissals.hidden(summary.key)) {
    // «Вернуть» стоит на месте строки, пока экран не перечитан.
    return dismissals.justHidden.includes(summary.key) ? (
      <UndoLine text={t('Строка скрыта')} onUndo={() => dismissals.set(summary.key, false)} />
    ) : null;
  }
  return (
    <div className="td-sum">
      <p>{sentence(summary)}</p>
      <div className="td-sum-acts">
        <RemindLink summary={summary} />
        {summary.silent > 0 ? (
          <Button busy={busy} onClick={archive}>
            {summary.remind.length > 0
              ? t('В архив {count}', { count: summary.silent })
              : t('В архив')}
          </Button>
        ) : null}
      </div>
      <HideButton onHide={() => dismissals.set(summary.key, true)} />
      {failed ? <StatusLine state="err" text={t('Не получилось сохранить. Повторите.')} /> : null}
    </div>
  );
}
