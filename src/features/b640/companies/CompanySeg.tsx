import { t } from '../../../../shared/i18n/t';
import { Link } from '../kit';
import { buildNodePath } from '../routes';

interface CompanySegProps {
  readonly current: 'v10' | 'o08';
  /** Числа на вкладках: пока не загрузились, подписи идут без них. */
  readonly all?: number;
  readonly want?: number;
}

/** Переключатель «Все компании · Хочу в компанию» (v2 g18): «Хочу» больше не вкладка «Откликов». */
export function CompanySeg({ current, all, want }: CompanySegProps) {
  const items = [
    { code: 'v10', label: t('Все компании'), count: all },
    { code: 'o08', label: t('Хочу в компанию'), count: want },
  ] as const;
  return (
    <nav className="co-seg" aria-label={t('Компании')}>
      {items.map((item) => (
        <Link
          key={item.code}
          to={buildNodePath(item.code)}
          aria-current={item.code === current ? 'page' : undefined}
        >
          {item.label}
          {item.count === undefined ? null : <span className="num">{item.count}</span>}
        </Link>
      ))}
    </nav>
  );
}
