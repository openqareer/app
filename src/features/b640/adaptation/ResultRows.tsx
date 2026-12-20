import { t } from '../../../../shared/i18n/t';
import type { CareerDiaryGoalCard } from '../../../../shared/careerDiaryCards';
import type {
  CareerDiaryResultItem,
  CareerDiaryResults90,
} from '../../../../shared/careerDiaryCheckpoints';
import { buildNodePath } from '../routes';
import { Link } from '../shell/Link';

/** 390: какие строки можно перенести в профиль и какие из них сняты. */
export interface RowChecks {
  readonly cards: readonly CareerDiaryGoalCard[];
  readonly skipped: ReadonlySet<string>;
  readonly toggle: (goalId: string, checked: boolean) => void;
}

function RowBox({
  item,
  pick,
}: {
  readonly item: CareerDiaryResultItem;
  readonly pick: RowChecks;
}) {
  const card = pick.cards.find((entry) => entry.id === item.goalId);
  const free = Boolean(card) && !card?.details.transfer;
  return (
    <>
      <input
        className="rs-box"
        type="checkbox"
        id={`rs-${item.goalId}`}
        aria-label={t('В профиль: {title}', { title: item.title })}
        disabled={!free}
        checked={card?.details.transfer ? true : free && !pick.skipped.has(item.goalId)}
        onChange={(event) => pick.toggle(item.goalId, event.target.checked)}
      />
      {/* B821: на 390 вся строка — цель нажатия галочки (adaptation-390: tap-targets-390.css); шире скрыта. */}
      {/* eslint-disable-next-line jsx-a11y/label-has-associated-control -- пустая область нажатия; у поля свой aria-label */}
      <label className="rs-hit" htmlFor={`rs-${item.goalId}`} aria-hidden="true" />
    </>
  );
}

interface Props {
  readonly results: CareerDiaryResults90;
  readonly moved: ReadonlySet<string>;
  readonly pick?: RowChecks;
}

export function ResultRows({ results, moved, pick }: Props) {
  if (results.items.length === 0) {
    // Без целей итогов нет: одно действие ведёт туда, где их задают (B645, 19.11).
    return (
      <>
        <p className="mod-text">{t('Целей с замерами за 90 дней нет')}</p>
        <div className="actions">
          <Link className="btn is-primary" to={buildNodePath('d02')}>
            {t('Задать цели')}
          </Link>
        </div>
      </>
    );
  }
  return (
    <ul className="rows exp-rows">
      {results.items.map((item) => (
        <li className="row" key={item.goalId}>
          {pick ? <RowBox item={item} pick={pick} /> : null}
          <div>
            <div className="row-title">{item.title}</div>
            <div className="row-sub">{item.line}</div>
          </div>
          {item.status === 'behind' ? <span className="tag part">{t('отстаёт')}</span> : null}
          {moved.has(item.goalId) ? <span className="tag ok">{t('Перенесено')}</span> : null}
        </li>
      ))}
    </ul>
  );
}
