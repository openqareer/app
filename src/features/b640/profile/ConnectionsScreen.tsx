import { t } from '../../../../shared/i18n/t';
import { useState } from 'react';
import {
  B640_CONNECTION_SEARCH_MAX,
  type B640ConnectionList,
} from '../../../../shared/b640Connections';
import { Button, Icon, InfoTip, Link } from '../kit';
import { buildNodePath, type B640Node } from '../routes';
import { BlockError, BlockSkeleton } from '../today/parts';
import { ConnectionRows } from './ConnectionRows';
import { connectionGroups, connectionsHeading, connectionsSummary } from './connectionsModel';
import { CONNECTIONS_STEP, useConnections } from './useConnections';
import './profile.css';
import './wide/links-wide.css';

const CIRCLES_LABEL = t('1 круг: вы знакомы. 2 круг: вас может представить общий знакомый');
const CIRCLES_TIP =
  t('Круг 1 — вы знакомы, круг 2 — вас может представить общий контакт, круг 3 — холодный отклик.');

interface ToolsProps {
  readonly query: string;
  readonly onQuery: (value: string) => void;
  readonly pool: boolean;
  readonly onPool: (value: boolean) => void;
}

/** Отметка «Только компании из подборки» — чип под поиском (g08c, на 390 и 1440). */
function PoolFilter({ pool, onPool }: Pick<ToolsProps, 'pool' | 'onPool'>) {
  return (
    <button
      className="chip ln-chip-pool"
      type="button"
      aria-pressed={pool}
      onClick={() => onPool(!pool)}
    >
      {t('Только компании из подборки')}
    </button>
  );
}

function Tools({ query, onQuery, pool, onPool }: ToolsProps) {
  return (
    <div className="ln-tools">
      <div className="field">
        <label className="vh" htmlFor="ln-q">
          {t('Поиск по связям')}
        </label>
        <input
          id="ln-q"
          type="text"
          inputMode="search"
          placeholder={t('Имя или компания')}
          maxLength={B640_CONNECTION_SEARCH_MAX}
          value={query}
          onChange={(event) => onQuery(event.target.value)}
        />
      </div>
      <PoolFilter pool={pool} onPool={onPool} />
    </div>
  );
}

function NoContacts() {
  return (
    <div className="actions">
      <Link className="btn is-primary" to={buildNodePath('a03')}>
        <Icon name="linkedin" />
        {t('Подключить LinkedIn')}
      </Link>
    </div>
  );
}

interface FoundProps {
  readonly list: B640ConnectionList;
  readonly feed: ReturnType<typeof useConnections>;
}

function Found({ list, feed }: FoundProps) {
  const left = list.total - list.items.length;
  const moreFailed = feed.failed === 'more';
  return (
    <>
      {list.items.length > 0 ? (
        <ConnectionRows groups={connectionGroups(list.items)} />
      ) : (
        <p className="mod-text" role="status">
          {t('Никого не нашли')}
        </p>
      )}
      {left > 0 ? (
        <div className="vl-foot">
          <Button busy={feed.busy} onClick={() => void feed.more()}>
            <span>
              {t('Показать ещё {count} · осталось', { count: Math.min(CONNECTIONS_STEP, left) })}{' '}
              <span className="num">{left}</span>
            </span>
          </Button>
        </div>
      ) : null}
      {feed.failed ? (
        <BlockError
          text={moreFailed ? t('Не удалось загрузить ещё связи.') : t('Не удалось загрузить связи.')}
          onRetry={() => (moreFailed ? void feed.more() : feed.retry())}
        />
      ) : null}
    </>
  );
}

interface HeadProps {
  readonly id: string;
  readonly list: B640ConnectionList | null;
}

/** «Мои связи», подсказка про круги и счёт связей (g08c: на 390 строкой ниже, на 1440 справа). */
function MobileHead({ id, list }: HeadProps) {
  return (
    <div className="lead-head ln-head-m">
      <h2 className="lead-title">
        <span id={id}>{t('Мои связи')}</span>
        <InfoTip label={CIRCLES_LABEL} text={CIRCLES_TIP} />
      </h2>
      {list ? (
        <p className="ln-sum num">
          {connectionsSummary(list.connections, list.selectionCompanies)}
        </p>
      ) : null}
    </div>
  );
}

function Head({ id, list }: HeadProps) {
  // Без связей считать нечего: «Связи ещё не подключены».
  if (list?.connections !== 0) return <MobileHead id={id} list={list} />;
  return (
    <div className="lead-head">
      <h2 className="lead-title is-long" id={id}>
        {connectionsHeading(0, list.selectionCompanies)}
      </h2>
    </div>
  );
}

/** p11 «Связи»: знакомые по компаниям, круг, путь к письму и черновик; ничего не отправляет. */
export function ConnectionsScreen({ node }: { readonly node: B640Node }) {
  const [query, setQuery] = useState('');
  const [pool, setPool] = useState(false);
  const feed = useConnections(query, pool);
  const { list } = feed;
  // p11b: у экрана без связей свой размер заголовка на 390.
  const titleId = list?.connections === 0 ? 'ln0-title' : 'ln-title';
  return (
    <div className="page" data-b640-node={node.code} data-b640-section={node.section}>
      <div className="col">
        <section className="lead ln-card" aria-labelledby={titleId}>
          <Head id={titleId} list={list} />
          {!list && !feed.failed ? <BlockSkeleton label={t('Загружаем связи')} rows={4} /> : null}
          {!list && feed.failed ? (
            <BlockError text={t('Не удалось загрузить связи.')} onRetry={feed.retry} />
          ) : null}
          {list && list.connections > 0 ? (
            <>
              <Tools query={query} onQuery={setQuery} pool={pool} onPool={setPool} />
              <Found list={list} feed={feed} />
            </>
          ) : null}
          {list && list.connections === 0 ? <NoContacts /> : null}
        </section>
      </div>
    </div>
  );
}
