import { t } from '../../../../../shared/i18n/t';
import { useMemo } from 'react';
import { Link } from '../../kit';
import { buildNodePath } from '../../routes';
import { conditionsPath } from '../../career/careerPaths';
import { useVacancyLinks } from '../../vacancies/vacancyLinks';
import { TableBlock } from '../../vacancies/list/TableBlock';
import { useRowInteractions } from '../../vacancies/list/useRowInteractions';
import { useVacancyList, type VacancyList } from '../../vacancies/list/useVacancyList';
import { CalmCard, ErrorCard, Go, LoadingCard } from './cards';
import { freshRows } from './wideModel';

function allLabel(list: VacancyList): string {
  if (!list.countKnown || list.count === 0) return t('Все вакансии');
  return t(
    'Все {count, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}}',
    { count: list.count },
  );
}

function Empty() {
  return (
    <CalmCard
      title={t('Подходящих вакансий пока нет')}
      text={t('Напишем, когда появятся. Можно расширить условия поиска.')}
    >
      <Go kind="line" to={conditionsPath()} label={t('Изменить условия')} />
    </CalmCard>
  );
}

/** «Новые вакансии по вашим ролям»: три строки той же таблицы, что в «Подборке». */
export function VacanciesBlock() {
  const links = useVacancyLinks();
  const rows = useRowInteractions(links);
  const list = useVacancyList(links, rows.hiddenIds);
  const { pool } = list;
  const items = useMemo(() => freshRows(list.all, new Date()), [list.all]);
  if (pool.matched.length === 0 && pool.loading)
    return <LoadingCard label={t('Загружаем вакансии')} />;
  if (pool.matched.length === 0 && pool.failed) {
    return (
      <ErrorCard text={t('Не удалось загрузить вакансии.')} onRetry={() => void pool.refresh?.()} />
    );
  }
  if (items.length === 0) return <Empty />;
  const env = { currency: list.currency, rates: list.rates, noRole: list.noRole };
  return (
    <section className="td-vacancies" aria-labelledby="td-vac-t">
      <div className="td-sec-h">
        <h2 id="td-vac-t">{t('Новые вакансии по вашим ролям')}</h2>
        <Link className="btn is-quiet" to={buildNodePath('s07')}>
          {allLabel(list)}
        </Link>
      </div>
      <div className="col vl vt-wrap td-vl">
        <TableBlock
          items={items}
          env={env}
          sort={list.sort}
          onSort={list.toggleSort}
          links={links}
          rows={rows}
          rates={list.rates}
          currency={{ value: list.currency, onChange: list.setCurrency }}
          collapsed
        />
      </div>
    </section>
  );
}
