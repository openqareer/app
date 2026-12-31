import { t } from '../../../../../shared/i18n/t';
import type { CurrencyRates } from '../../../../../shared/currencyRates';
import type { ApplicationView } from '../../../applications/applicationsApi';
import type { MatchedVacancyItem } from '../../../coach/cabinetTypes';
import { vacancyFitMark } from '../../../vacancies/vacancyFitModel';
import { Icon, Link } from '../../kit';
import { buildNodePath } from '../../routes';
import { fitTierWord, rowMoneyView, rowDate, rowFormat, rowGeoCities, type MoneyCurrency } from '../format';
import { appliedOn, isSaved } from '../vacancyLinks';
import { NO_COMPANY, companyNodePath } from '../companyPath';
import { PlaceInline } from './PlaceInline';
import { RowMenu, type MenuView, type RowMenuActions } from './RowMenu';
import { useWideList } from './useWideList';
import { useNarrowScreen } from '../../career/useNarrowScreen';
import { WideActions, WideDateCell, WideFit, WideGeo, WideRole } from './WideRowCells';

export interface RowEnv {
  readonly currency: MoneyCurrency;
  readonly rates?: CurrencyRates;
  /** У кампании нет ролей: процент не считается, ссылка «Выберите роль». */
  readonly noRole: boolean;
}

/** Строка в режиме «Помочь выбрать»: вердикт hide с причиной и флажком. */
export interface RowPick {
  readonly checked: boolean;
  readonly reason: string;
  readonly onToggle: () => void;
}

export interface VacancyRowProps {
  readonly item: MatchedVacancyItem;
  readonly env: RowEnv;
  readonly application?: ApplicationView;
  /** B879: звезда строки с несколькими городами; отметка отклика может быть из другого города. */
  readonly saved?: boolean;
  readonly wanted: boolean;
  readonly open: boolean;
  readonly menuView: MenuView | null;
  readonly menuActions: RowMenuActions;
  readonly onToggleOpen: () => void;
  readonly onToggleSaved: () => void;
  readonly onMenu: (view: MenuView) => void;
  readonly onCloseMenu: () => void;
  readonly pick?: RowPick;
}

export function FitCell({ item, env }: { item: MatchedVacancyItem; env: RowEnv }) {
  const mark = vacancyFitMark(item.explanation.fitView);
  if (mark.kind === 'number') {
    return (
      <span className={`fit vt-fit is-${mark.tier} num`}>
        {mark.percent}
        <small>%</small>
        <span className="vh"> {t('совпадение, {tier}', { tier: fitTierWord(mark.tier) })}</span>
        <span className="vt-lv" aria-hidden="true">
          {[1, 2, 3, 4].map((tick) => (
            <i key={tick} className={tick <= Math.min(4, Math.max(1, Math.floor(mark.percent / 20))) ? 'on' : ''} />
          ))}
        </span>
        <small className="vt-fit-n" aria-hidden="true">
          {mark.caption}
        </small>
      </span>
    );
  }
  if (mark.kind === 'pending') {
    return (
      <span className="vt-counting">
        <Icon name="hourglass" />
        {t('считаем')}
      </span>
    );
  }
  if (env.noRole) {
    return (
      <Link className="row-act vt-fitlink" to={buildNodePath('s10')}>
        {t('Выберите роль')}
      </Link>
    );
  }
  if (mark.caption === t('нет профиля')) {
    return (
      <Link className="row-act vt-fitlink" to={buildNodePath('p04')}>
        {t('Добавить опыт')}
      </Link>
    );
  }
  return <span className="num">{mark.caption}</span>;
}

export function MoneyCell({ item, env }: { item: MatchedVacancyItem; env: RowEnv }) {
  const money = rowMoneyView(item, { currency: env.currency, rates: env.rates });
  const salary = item.cluster.salary;
  const unset = !money.estimate && salary?.from === undefined && salary?.to === undefined;
  return (
    <span className={`vt-main num${unset ? ' is-none' : ''}`} title={money.title}>
      {money.amount ?? money.text}
      {money.unit ? <span className="vt-cur"> {money.unit}</span> : null}
      {money.estimate ? <span className="vh">, {money.title}</span> : null}
    </span>
  );
}

/** Компания строки: ссылка на карточку v10b, а без компании — текст. */
export function CompanyName({
  name,
  vacancyId,
}: {
  readonly name: string | null | undefined;
  readonly vacancyId?: string;
}) {
  const text = name?.trim() ?? '';
  const path = companyNodePath(text, vacancyId);
  return path ? (
    <Link className="vt-co" to={path}>
      {text}
    </Link>
  ) : (
    <span className="vt-co">{text || NO_COMPANY}</span>
  );
}

export function CompanyCell({ item, application }: { item: MatchedVacancyItem; application?: ApplicationView }) {
  return (
    <>
      <CompanyName name={item.cluster.canonicalCompany} vacancyId={item.cluster.id} />
      {appliedOn(application) ? (
        <span
          className="tag ok va-tag"
          role="img"
          aria-label={t('Вы откликнулись')}
          title={t('Вы откликнулись')}
        >
          <Icon name="check" />
          <span className="va-tag-t" aria-hidden="true">
            {t('Откликнулся')}
          </span>
        </span>
      ) : null}
    </>
  );
}

function Actions(props: VacancyRowProps) {
  const { item, application, menuView } = props;
  const phone = useNarrowScreen();
  const saved = props.saved ?? isSaved(application);
  const favLabel = saved ? t('Убрать из сохранённых') : t('Сохранить вакансию');
  const name = `${item.cluster.canonicalTitle}, ${item.cluster.canonicalCompany ?? ''}`;
  const menuId = `va-m-${item.cluster.id}`;
  const hiding = menuView === 'hide';
  const more = menuView !== null && !hiding;
  const toggle = (view: MenuView, current: boolean) => (current ? props.onCloseMenu() : props.onMenu(view));
  return (
    <div className={`va${menuView ? ' has-m' : ''}`} role="group" aria-label={t('Действия: {name}', { name })}>
      <button
        className={`va-b va-fav${saved ? ' is-on' : ''}`}
        type="button"
        title={favLabel}
        aria-label={`${saved ? t('Сохранено') : t('Сохранить')}: ${name}`}
        aria-pressed={saved}
        onClick={props.onToggleSaved}
      >
        <Icon name={phone ? 'bookmark' : saved ? 'starf' : 'star'} />
      </button>
      <button
        className="va-b va-no"
        type="button"
        title={t('Не подходит')}
        aria-label={t('Не подходит')}
        aria-expanded={hiding}
        aria-controls={hiding ? menuId : undefined}
        onClick={() => toggle('hide', hiding)}
      >
        <Icon name="close" />
      </button>
      <button
        className="va-b va-more"
        type="button"
        title={t('Ещё действия')}
        aria-label={t('Ещё: не подходит, скрыть, поделиться. {name}', { name })}
        aria-expanded={more}
        aria-controls={more ? menuId : undefined}
        onClick={() => toggle('list', more)}
      >
        <Icon name="more" />
      </button>
      {menuView ? <RowMenu key={menuView} item={item} initialView={menuView} actions={props.menuActions} onClose={props.onCloseMenu} /> : null}
    </div>
  );
}

/** Ячейка «Роль»: название, метка «Хочу», в режиме «Помочь выбрать» ещё флажок и причина. */
function RoleCell({ item, application, wanted, open, pick, onToggleOpen }: VacancyRowProps) {
  const { cluster } = item;
  const phone = useNarrowScreen();
  return (
    <td className="vt-c vt-role">
      <div className="vt-rl">
        {pick ? (
          <input
            className="vz-ck"
            type="checkbox"
            checked={pick.checked}
            aria-label={t('Скрыть: {name}', {
              name: `${cluster.canonicalTitle}, ${cluster.canonicalCompany ?? ''}`,
            })}
            onChange={pick.onToggle}
          />
        ) : null}
        {phone ? (
          // B821: на телефоне вакансия — отдельный экран, а не раскрытие в списке.
          <h3 className="vt-h">
            <Link className="vt-toggle" title={cluster.canonicalTitle} to={buildNodePath('v04', { vacancyId: cluster.id })}>
              <span>{cluster.canonicalTitle}</span>
            </Link>
          </h3>
        ) : (
          <button className="vt-toggle" type="button" aria-expanded={open} aria-controls={open ? `vacancy-details-${cluster.id}` : undefined} title={cluster.canonicalTitle} onClick={onToggleOpen}>
            <span>{cluster.canonicalTitle}</span>
            <Icon name="down" className="vt-chev" />
          </button>
        )}
        {pick ? <span className="vz-why">{pick.reason}</span> : null}
        {wanted ? (
          <Link
            className="tag va-tag vg-want"
            title={t('Хочу в компанию')}
            to={buildNodePath('o08')}
          >
            <Icon name="building" />
            <span className="vh">{t('Хочу в компанию')}</span>
          </Link>
        ) : null}
      </div>
      <div className="vt-co-u">
        <CompanyCell item={item} application={application} />
        <PlaceInline place={rowGeoCities(item)} format={rowFormat(item)} />
      </div>
    </td>
  );
}

/** Город и, на 390, формат работы рядом с ним. */
function NarrowGeo({ item, geo }: { item: MatchedVacancyItem; geo: string }) {
  const format = rowFormat(item);
  return (
    <>
      {geo}
      {format && !geo.toLowerCase().includes(format.toLowerCase()) ? <small className="vt-fmt-u">{format}</small> : null}
    </>
  );
}

/** Строка таблицы подборки: разметка и классы макета s07. */
export function VacancyRow(props: VacancyRowProps) {
  const { item, env, application, open, pick } = props;
  const { cluster } = item;
  const geo = rowGeoCities(item);
  const pending = vacancyFitMark(item.explanation.fitView).kind === 'pending';
  const wide = useWideList();
  const done = Boolean(appliedOn(application));
  return (
    <tr className={`vt-row${open ? ' is-open' : ''}${pending ? ' is-counting' : ''}${pick?.checked ? ' is-pick' : ''}${wide && done ? ' is-done' : ''}`}>
      {wide ? <WideRole {...props} /> : <RoleCell {...props} />}
      <td className="vt-c vt-company" title={cluster.canonicalCompany}>
        <CompanyCell item={item} application={application} />
      </td>
      <td className="vt-c vt-money">
        <MoneyCell item={item} env={env} />
      </td>
      <td className="vt-c vt-fitc">{wide ? <WideFit item={item} env={env} /> : <FitCell item={item} env={env} />}</td>
      <td className="vt-c vt-geo" title={geo}>
        {wide ? <WideGeo item={item} /> : <NarrowGeo item={item} geo={geo} />}
      </td>
      <td className="vt-c vt-format">{rowFormat(item)}</td>
      <td className="vt-c vt-date num">{wide ? <WideDateCell item={item} /> : rowDate(item)}</td>
      <td className="vt-c vt-acts">{wide ? <WideActions {...props} /> : <Actions {...props} />}</td>
    </tr>
  );
}
