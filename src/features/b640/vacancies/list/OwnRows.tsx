import { t } from '../../../../../shared/i18n/t';
import { useEffect, useState, type ReactNode } from 'react';
import type { OwnVacancy, OwnVacancyDetail } from '../../../../../shared/b640OwnVacancy';
import { workFormatLabel } from '../../../../../shared/vacancyWorkFormat';
import { placeLabel } from '../../../i18n/placeLabel';
import { rich } from '../../../i18n/rich';
import { Icon, Link, useIsMobile } from '../../kit';
import { buildNodePath } from '../../routes';
import { fitTierWord, isoRowDate, safeHttpUrl, salaryMoneyView, type MoneyOptions } from '../format';
import { getOwnVacancy } from '../ownVacancyApi';
import { isSaved, type VacancyLinks } from '../vacancyLinks';
import { useOwnSavedToggle } from './useSavedToggle';
import { SaveButton } from './WideRowCells';
import { OwnRequirements, OwnText } from './OwnDetailParts';
import { OwnMenu } from './OwnMenu';
import { useWideList } from './useWideList';
import { useNarrowScreen } from '../../career/useNarrowScreen';
import { fitTicks } from './wideModel';
import { vacancyFitTier } from '../../../../../shared/vacancyFitPercent';

const hiddenText = (text: string) => <span className="vh">{text}</span>;

/** «3 из 5» в колонке совпадения: процента у своей вакансии нет. */
function CoverageCell({ item }: { item: OwnVacancy }) {
  if (item.coverage) {
    return (
      <span className="num">
        {rich(
          t('{matched} из {total}<h> требований есть в профиле</h>', {
            matched: item.coverage.matched,
            total: item.coverage.total,
          }),
          { h: hiddenText },
        )}
      </span>
    );
  }
  if (item.comparing) {
    return (
      <span className="vt-counting">
        <Icon name="hourglass" />
        {t('считаем')}
      </span>
    );
  }
  return <span className="num">—</span>;
}

function useDetail(id: string): OwnVacancyDetail | null | 'failed' {
  const [detail, setDetail] = useState<OwnVacancyDetail | null | 'failed'>(null);
  useEffect(() => {
    const controller = new AbortController();
    getOwnVacancy(id, controller.signal).then(setDetail, () => {
      if (!controller.signal.aborted) setDetail('failed');
    });
    return () => controller.abort();
  }, [id]);
  return detail;
}

function OwnDetailBody({ detail }: { detail: OwnVacancyDetail }) {
  const url = safeHttpUrl(detail.url);
  return (
    <>
      <p className="v4-one">{t('Сравнение с одной вакансией — не оценка рынка')}</p>
      <OwnRequirements fit={detail.fit} />
      <OwnText text={detail.text} />
      {url ? (
        <a
          className="row-act vs-open"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t('Открыть на сайте')}
        >
          <Icon name="out" />
          <span className="vs-open-t">{t('Открыть на сайте')}</span>
        </a>
      ) : null}
      <Link
        className="row-act vs-open"
        to={buildNodePath('v04', { vacancyId: detail.id })}
        aria-label={t('Открыть полностью')}
      >
        <Icon name="right" />
        <span className="vs-open-t">{t('Открыть полностью')}</span>
      </Link>
    </>
  );
}

function OwnDetail({ item }: { item: OwnVacancy }) {
  const detail = useDetail(item.id);
  return (
    <tr className="vt-detail-row">
      <td colSpan={8}>
        <section
          className="vd vs"
          id={`vacancy-details-${item.id}`}
          aria-label={t('Ваша вакансия: {title}', { title: item.title })}
        >
          {detail === null ? (
            <p className="va-add-st" role="status" aria-busy="true">
              <Icon name="hourglass" />
              {t('Загружаем…')}
            </p>
          ) : detail === 'failed' ? (
            <p className="va-add-st" role="alert">
              {t('Не удалось открыть вакансию')}
            </p>
          ) : (
            <OwnDetailBody detail={detail} />
          )}
        </section>
      </td>
    </tr>
  );
}

/** B676: деньги своей вакансии — тем же правилом, что у строк подборки (в месяц, в валюте списка). */
function OwnMoney({ item, money }: { item: OwnVacancy; money: MoneyOptions }) {
  const view = salaryMoneyView(item.salary ?? undefined, money);
  const unset = item.salary?.from === undefined && item.salary?.to === undefined;
  return (
    <span className={`vt-main num${unset ? ' is-none' : ''}`} title={view.title}>
      {view.amount ?? view.text}
      {view.unit ? <span className="vt-cur"> {view.unit}</span> : null}
    </span>
  );
}

interface OwnRowProps {
  readonly item: OwnVacancy;
  readonly money: MoneyOptions;
  readonly open: boolean;
  readonly onToggle: () => void;
  readonly onRemove: () => void;
  /** Нет, когда экран не знает о сохранённых. */
  readonly save: { readonly saved: boolean; readonly onToggle: () => void } | null;
  /** Окно «…» на 390 (B676): одно на список, как у строк подборки. */
  readonly menuOpen: boolean;
  readonly onMenu: (open: boolean) => void;
}

function OwnRow(props: OwnRowProps) {
  const wide = useWideList();
  return wide ? <WideOwnRow {...props} /> : <NarrowOwnRow {...props} />;
}

function WideOwnRole({ item }: { item: OwnVacancy }) {
  return (
    <div className="vw-rt">
      <h3>
        <Link to={buildNodePath('v04', { vacancyId: item.id })} title={item.title}>
          {item.title}
        </Link>
      </h3>
      {item.company ? <div className="vw-co">{item.company}</div> : null}
      <div className="vw-meta">
        <span className="vw-pill is-off">{t('Вы добавили')}</span>
      </div>
    </div>
  );
}

function WideOwnActions({ item, open, onToggle, onRemove, save, menuOpen, onMenu }: Omit<OwnRowProps, 'money'>) {
  return (
    <div
      className={`va vw-acts${menuOpen ? ' has-m' : ''}`}
      role="group"
      aria-label={t('Действия: {title}', { title: item.title })}
    >
      {save ? (
        <SaveButton saved={save.saved} name={ownName(item)} onToggle={save.onToggle} />
      ) : null}
      <button
        className="vw-ib va-more"
        type="button"
        aria-label={t('Ещё действия: {ownName}', { ownName: ownName(item) })}
        title={t('Ещё действия')}
        aria-expanded={menuOpen}
        aria-controls={menuOpen ? `va-m-${item.id}` : undefined}
        onClick={() => onMenu(!menuOpen)}
      >
        <Icon name="more" />
      </button>
      <button
        className={`vw-ib vw-toggle${open ? ' is-open' : ''}`}
        type="button"
        aria-expanded={open}
        aria-controls={open ? `vacancy-details-${item.id}` : undefined}
        aria-label={`${open ? t('Свернуть') : t('Раскрыть')}: ${ownName(item)}`}
        onClick={onToggle}
      >
        <Icon name="down" />
      </button>
      {menuOpen ? <OwnMenu id={item.id} title={item.title} url={safeHttpUrl(item.url)} onRemove={onRemove} onClose={() => onMenu(false)} /> : null}
    </div>
  );
}

/** Своя вакансия на широком экране (g14): метка «Вы добавили», действия в «…». */
function WideOwnRow({
  item,
  money,
  open,
  onToggle,
  onRemove,
  save,
  menuOpen,
  onMenu,
}: OwnRowProps) {
  const place = ownPlace(item);
  const format = item.workFormat ? (workFormatLabel(item.workFormat) ?? '').toLowerCase() : '';
  return (
    <tr className={`vt-row${open ? ' is-open' : ''}${item.comparing ? ' is-counting' : ''}`}>
      <td className="vt-c vt-role">
        <WideOwnRole item={item} />
      </td>
      <td className="vt-c vt-company">{item.company ?? '—'}</td>
      <td className="vt-c vt-money">
        <OwnMoney item={item} money={money} />
      </td>
      <td className="vt-c vt-fitc">
        <OwnFit item={item} />
      </td>
      <td className="vt-c vt-geo" title={place}>
        {place}
        {format && format !== place.toLowerCase() ? <small>{format}</small> : null}
      </td>
      <td className="vt-c vt-format">{format}</td>
      <td className="vt-c vt-date num">{ownDate(item)}</td>
      <td className="vt-c vt-acts">
        <WideOwnActions item={item} open={open} onToggle={onToggle} onRemove={onRemove} save={save} menuOpen={menuOpen} onMenu={onMenu} />
      </td>
    </tr>
  );
}

/** Процент своей вакансии — доля требований, найденных в профиле; меньше трёх требований — словами. */
function OwnFit({ item }: { item: OwnVacancy }) {
  const { coverage } = item;
  if (!coverage || coverage.total < OWN_FIT_MIN) {
    return (
      <span className="vw-fit is-none">
        <b>{item.comparing ? t('считаем…') : t('мало требований')}</b>
        <small>
          {item.comparing
            ? t('появится через минуту')
            : coverage
              ? t('всего {total} треб.', { total: coverage.total })
              : ''}
        </small>
      </span>
    );
  }
  const percent = Math.round((coverage.matched / coverage.total) * 100);
  return (
    <span className="vw-fit">
      <b className={`fit vt-tone is-${vacancyFitTier(percent)} num`}>
        {percent}
        <span className="vw-pc"> %</span>
        <span className="vw-lv" aria-hidden="true">
          {[1, 2, 3, 4].map((tick) => (
            <i key={tick} className={tick <= fitTicks(percent) ? 'on' : ''} />
          ))}
        </span>
      </b>
      <small>{t('по {total} треб.', { total: coverage.total })}</small>
    </span>
  );
}

const OWN_FIT_MIN = 3;

const ownName = (item: OwnVacancy) => (item.company ? `${item.title}, ${item.company}` : item.title);

function NarrowOwnActions({ item, onRemove, save, menuOpen, onMenu }: Pick<OwnRowProps, 'item' | 'onRemove' | 'save' | 'menuOpen' | 'onMenu'>) {
  const mobile = useIsMobile();
  return (
    <div
      className={`va${menuOpen ? ' has-m' : ''}`}
      role="group"
      aria-label={t('Действия: {title}', { title: item.title })}
    >
      {save ? (
        <button
          className={`va-b va-fav${save.saved ? ' is-on' : ''}`}
          type="button"
          title={save.saved ? t('Убрать из сохранённых') : t('Сохранить вакансию')}
          aria-label={`${save.saved ? t('Сохранено') : t('Сохранить')}: ${ownName(item)}`}
          aria-pressed={save.saved}
          onClick={save.onToggle}
        >
          <Icon name={mobile ? 'bookmark' : save.saved ? 'starf' : 'star'} />
        </button>
      ) : null}
      {mobile && save ? null : (
        <button
          className="va-b va-no"
          type="button"
          title={t('Удалить')}
          aria-label={t('Удалить: {title}', { title: item.title })}
          onClick={onRemove}
        >
          <Icon name="trash" />
        </button>
      )}
      {mobile ? (
        <button
          className="va-b va-more"
          type="button"
          title={t('Ещё действия')}
          aria-label={t('Ещё действия: {ownName}', { ownName: ownName(item) })}
          aria-expanded={menuOpen}
          aria-controls={menuOpen ? `va-m-${item.id}` : undefined}
          onClick={() => onMenu(!menuOpen)}
        >
          <Icon name="more" />
        </button>
      ) : null}
      {menuOpen ? <OwnMenu id={item.id} title={item.title} onRemove={onRemove} onClose={() => onMenu(false)} /> : null}
    </div>
  );
}

/** Совпадение своей вакансии на 390: тем же крупным процентом, что у строк подборки. */
function PhoneOwnFit({ item }: { item: OwnVacancy }) {
  const percent = ownPercent(item);
  if (percent === null) {
    return item.comparing || !item.coverage ? (
      <CoverageCell item={item} />
    ) : (
      <span className="num">{t('мало требований')}</span>
    );
  }
  const tier = vacancyFitTier(percent);
  return (
    <span className={`fit vt-fit is-${tier} num`}>
      {percent}
      <small>%</small>
      <span className="vh"> {t('совпадение, {tier}', { tier: fitTierWord(tier) })}</span>
    </span>
  );
}

/** «Компания · город · формат» под названием; на широкой узкой таблице это отдельные столбцы. */
function OwnCompanyLine({ item, place }: { item: OwnVacancy; place: string }) {
  const format = item.workFormat ? (workFormatLabel(item.workFormat) ?? '').toLowerCase() : '';
  return (
    <div className="vt-co-u">
      {item.company ? <span className="vt-co">{item.company}</span> : null}
      <span className="vt-geo-u">
        {place}
        {format && !place.toLowerCase().includes(format) ? <small className="vt-fmt-u">{format}</small> : null}
      </span>
    </div>
  );
}

/** Место своей вакансии; без него — «Удалённо» или «Не указана». */
function ownPlace(item: OwnVacancy): string {
  if (item.location) return placeLabel(item.location);
  return item.workFormat === 'remote' ? t('Удалённо') : t('Не указана');
}

function ownDate(item: OwnVacancy): string {
  const day = isoRowDate(item.createdAt);
  return day === isoRowDate(new Date().toISOString()) ? t('сегодня') : day;
}

function NarrowOwnRow({ item, money, open, onToggle, onRemove, save, menuOpen, onMenu }: OwnRowProps) {
  const phone = useNarrowScreen();
  const place = ownPlace(item);
  return (
    <tr className={`vt-row${open ? ' is-open' : ''}${item.comparing ? ' is-counting' : ''}`}>
      <td className="vt-c vt-role">
        <div className="vt-rl">
          <button className="vt-toggle" type="button" aria-expanded={open} aria-controls={open ? `vacancy-details-${item.id}` : undefined} title={item.title} onClick={onToggle}>
            <span>{item.title}</span>
            <Icon name="down" className="vt-chev" />
          </button>
          {phone ? (
            // Макет 390 (g14): строка выглядит как остальные; отметку слышит чтение с экрана.
            <span className="vh va-mine">{t('ваша вакансия, видна только вам')}</span>
          ) : (
            <span className="tag va-tag va-mine" title={t('Видна только вам')}>
              {rich(t('ваша<h>, видна только вам</h>'), { h: hiddenText })}
            </span>
          )}
        </div>
        <OwnCompanyLine item={item} place={place} />
      </td>
      <td className="vt-c vt-company" title={item.company ?? undefined}>
        {item.company ?? '—'}
      </td>
      <td className="vt-c vt-money">
        <OwnMoney item={item} money={money} />
      </td>
      <td className="vt-c vt-fitc">
        {phone ? <PhoneOwnFit item={item} /> : <CoverageCell item={item} />}
      </td>
      <td className="vt-c vt-geo" title={place}>
        {place}
      </td>
      <td className="vt-c vt-format">{item.workFormat ? (workFormatLabel(item.workFormat) ?? '') : ''}</td>
      <td className="vt-c vt-date num">{phone ? ownDate(item) : isoRowDate(item.createdAt)}</td>
      <td className="vt-c vt-acts">
        <NarrowOwnActions item={item} onRemove={onRemove} save={save} menuOpen={menuOpen} onMenu={onMenu} />
      </td>
    </tr>
  );
}

export interface OwnRowsProps {
  readonly items: readonly OwnVacancy[];
  /** Валюта и курс списка: деньги своей вакансии показываются как у строк подборки. */
  readonly money: MoneyOptions;
  readonly onRemove: (id: string) => void;
  /** Карточки откликов: по ним строка знает «сохранена» (B843). */
  readonly links?: Pick<VacancyLinks, 'byCluster' | 'toggleOwnSaved'>;
}

export interface OwnTableRow {
  readonly id: string;
  /** Нет, пока требования не посчитаны или их меньше трёх. */
  readonly percent: number | null;
  readonly nodes: readonly ReactNode[];
}

function ownPercent({ coverage }: OwnVacancy): number | null {
  if (!coverage || coverage.total < OWN_FIT_MIN) return null;
  return Math.round((coverage.matched / coverage.total) * 100);
}

/** Строки своих вакансий с общим состоянием: раскрытие, окно действий, ☆. */
export function useOwnRows({ items, money, onRemove, links }: OwnRowsProps): readonly OwnTableRow[] {
  const toggleSaved = useOwnSavedToggle(links);
  const [openId, setOpenId] = useState<string | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  return items.map((item): OwnTableRow => {
    const open = openId === item.id;
    const saved = isSaved(links?.byCluster.get(item.id));
    const row = (
      <OwnRow
        key={item.id}
        item={item}
        money={money}
        open={open}
        onToggle={() => setOpenId(open ? null : item.id)}
        onRemove={() => {
          // Удалённая вакансия не остаётся в «Сохранённых»; архив карточки делает и сервер.
          if (saved) void links?.toggleOwnSaved(item).catch(() => undefined);
          onRemove(item.id);
        }}
        save={links ? { saved, onToggle: () => toggleSaved(item) } : null}
        menuOpen={menuId === item.id}
        onMenu={(next) => setMenuId(next ? item.id : null)}
      />
    );
    const nodes = open ? [row, <OwnDetail key={`${item.id}-detail`} item={item} />] : [row];
    return { id: item.id, percent: ownPercent(item), nodes };
  });
}

/** Свои вакансии кандидата строками перед таблицей, с меткой «ваша». */
export function OwnRowsBody({ rows }: { readonly rows: readonly OwnTableRow[] }) {
  if (rows.length === 0) return null;
  return <tbody className="vt-own">{rows.flatMap((row) => row.nodes)}</tbody>;
}

export function OwnRows(props: OwnRowsProps) {
  return <OwnRowsBody rows={useOwnRows(props)} />;
}
