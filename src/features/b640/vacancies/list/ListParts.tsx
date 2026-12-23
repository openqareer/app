import { t } from '../../../../../shared/i18n/t';
import type { MatchedPool } from '../../../vacancies/useMatchedPool';
import { rich } from '../../../i18n/rich';
import { Icon, InfoTip, Link } from '../../kit';
import { buildNodePath } from '../../routes';
import type { VacancyLinks } from '../vacancyLinks';
import { PAGE_SIZE, footOf } from './sortModel';
import { useWideList } from './useWideList';

export const FIT_TIP = t('Совпадение требований вакансии с подтверждённым опытом профиля.');

/** Конец фразы в карточке ошибки на широком экране. */
const dot = (wide: boolean): string => (wide ? '.' : '');

/** Сбой чтения подборки или отметок: строка с «Повторить» на месте, введённое не теряется. */
export function LoadErrors({
  pool,
  links,
  poolFailed,
  poolText = t('Подборка не обновилась'),
}: {
  pool: Pick<MatchedPool, 'refresh'>;
  links: VacancyLinks;
  poolFailed: boolean;
  poolText?: string;
}) {
  const wide = useWideList();
  const retry = wide ? 'btn is-line' : 'row-act';
  const marks = wide
    ? t('Отметки «сохранено» и «откликнулись» не загрузились.')
    : t('Отметки «сохранено» и «откликнулся» не загрузились');
  return (
    <>
      {poolFailed ? (
        <div className="vl-err" role="alert">
          <Icon name="warn" />
          <span>
            {poolText}
            {dot(wide)}
          </span>
          <button className={retry} type="button" onClick={() => pool.refresh?.()}>
            <Icon name="refresh" />
            {t('Повторить')}
          </button>
        </div>
      ) : null}
      {links.failed ? (
        <div className="vl-err" role="alert">
          <Icon name="warn" />
          <span>{marks}</span>
          <button className={retry} type="button" onClick={links.reload}>
            <Icon name="refresh" />
            {t('Повторить')}
          </button>
        </div>
      ) : null}
    </>
  );
}

export function LoadingLine({
  text = t('Загружаем подборку…'),
  skeleton = true,
}: {
  text?: string;
  /** Полосы вместо строк: пока читается список, а не считаются его числа. */
  skeleton?: boolean;
}) {
  const wide = useWideList();
  if (!wide) {
    return (
      <p className="ls-state" role="status">
        {text}
      </p>
    );
  }
  return (
    <div className="ls-state vw-card vw-loading" role="status" aria-busy="true">
      <p>{text.replace(/…$/u, '')}</p>
      {skeleton ? (
        <span className="vw-skel" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      ) : null}
    </div>
  );
}

export function CountTitle({ count, word, tip }: { count: number; word: string; tip?: boolean }) {
  return (
    <h2 id="list-title" className="vl-count">
      <span className="num">{count}</span>
      <span className="vl-word"> {word}</span>
      {tip ? <InfoTip label={t('Как посчитано')} text={FIT_TIP} /> : null}
    </h2>
  );
}

/** Подвал «Показать ещё»; `total` равен `null`, когда остаток неизвестен: кнопка без числа. */
export function MoreFoot({ total, shown, onMore }: { total: number | null; shown: number; onMore: () => void }) {
  const foot = total === null ? { step: PAGE_SIZE, left: null } : footOf(total, shown);
  if (!foot) return null;
  return (
    <div className="vl-foot">
      <button className="btn" type="button" onClick={onMore}>
        <Icon name="down" />
        <span>
          {foot.left === null
            ? t('Показать ещё {step}', { step: foot.step })
            : rich(
                t('Показать ещё {step} · осталось <n>{left}</n>', {
                  step: foot.step,
                  left: foot.left,
                }),
                { n: (text) => <span className="num">{text}</span> },
              )}
        </span>
      </button>
    </div>
  );
}

/** Полоса над списком: пустой профиль (p04) или роль не выбрана (s10). */
export function GapStrip({ kind }: { kind: 'profile' | 'role' }) {
  const profile = kind === 'profile';
  const wide = useWideList();
  if (wide && !profile) {
    return (
      <section className="vw-card vw-state sk-strip" aria-label={t('Роль не выбрана')}>
        <b>{t('Выберите роль, и посчитаем совпадение')}</b>
        <p>{t('Вакансии по опыту показаны без процента')}</p>
        <Link className="btn is-line" to={buildNodePath('s10')}>
          {t('Выбрать роль')}
        </Link>
      </section>
    );
  }
  return (
    <section
      className="gap-strip sk-strip"
      aria-label={profile ? t('Профиль пуст') : t('Роль не выбрана')}
    >
      <p>{profile ? t('Опыта в профиле нет') : t('Роль поиска не выбрана')}</p>
      <Link
        className={profile ? 'btn' : 'btn is-primary'}
        to={buildNodePath(profile ? 'p04' : 's10')}
      >
        <Icon name={profile ? 'plus' : 'target'} />
        {profile ? t('Добавить опыт') : t('Выбрать роль')}
      </Link>
    </section>
  );
}

export function EmptyByFilters({ blockers, onRemove, onReset, onDropCondition }: { blockers: ReadonlyArray<{ readonly kind: string; readonly label: string }>; onRemove: (kind: string) => void; onReset: () => void; onDropCondition?: (() => void) | undefined }) {
  const wide = useWideList();
  return (
    <div className="vl-empty" role="status">
      <p className="vl-empty-t">{t('По фильтрам ничего')}</p>
      <div className="vl-empty-a">
        {blockers.map((blocker) => (
          <button key={blocker.kind} className="btn" type="button" onClick={() => onRemove(blocker.kind)}>
            {wide ? null : <Icon name="close" />}
            {t('Снять: {label}', { label: blocker.label })}
          </button>
        ))}
        {onDropCondition ? (
          <button className="btn" type="button" onClick={onDropCondition}>
            {wide ? null : <Icon name="close" />}
            {t('Снять условие')}
          </button>
        ) : null}
        <button className={wide ? 'btn is-quiet' : 'btn is-primary'} type="button" onClick={onReset}>
          {wide ? null : <Icon name="close" />}
          {t('Снять все фильтры')}
        </button>
      </div>
    </div>
  );
}

/** Сбой серверной сортировки: строка на месте таблицы, прочитанные порции остаются. */
export function SortError({ onRetry }: { onRetry: () => void }) {
  const wide = useWideList();
  return (
    <div className="vl-err" role="alert">
      <Icon name="warn" />
      <span>
        {t('Подборка не отсортировалась')}
        {dot(wide)}
      </span>
      <button className={wide ? 'btn is-line' : 'row-act'} type="button" onClick={onRetry}>
        <Icon name="refresh" />
        {t('Повторить')}
      </button>
    </div>
  );
}
