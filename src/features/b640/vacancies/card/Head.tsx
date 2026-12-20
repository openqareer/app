import { t } from '../../../../../shared/i18n/t';
import type { MatchedVacancyItem } from '../../../coach/cabinetTypes';
import { Icon, Link } from '../../kit';
import { rowFormat, rowGeo } from '../format';
import { NO_COMPANY } from '../companyPath';
import { CityPick } from './CityPick';
import { SaveButton, type SaveButtonProps } from './SaveButton';

export interface HeadProps {
  readonly item: MatchedVacancyItem;
  /** `null` — у вакансии нет компании: ссылки на её карточку нет. */
  readonly companyPath: string | null;
  readonly save: Omit<SaveButtonProps, 'mobile'> | null;
  /** v04f: удалёнка только из блока стран без России — «Удалённо · только EMEA». */
  readonly countryRisk?: boolean;
}

const LONG_TITLE = 40;

/** «Удалённо · EMEA» → «Удалённо · только EMEA». */
export function onlyArea(geo: string): string {
  const [remote, area, ...rest] = geo.split(' · ');
  if (remote !== t('Удалённо') || !area || rest.length > 0 || area.startsWith(t('только {area}', { area: '' })))
    return geo;
  return `${remote} · ${t('только {area}', { area })}`;
}

/** Шапка: компания, «Город · формат», название и «Сохранить» (на 390 — в углу шапки). */
export function Head({ item, companyPath, save, countryRisk = false }: HeadProps) {
  const { cluster } = item;
  const geo = countryRisk ? onlyArea(rowGeo(item)) : rowGeo(item);
  const format = rowFormat(item);
  // «Удалённо · везде» уже называет формат: второй раз его не пишем.
  const remote = geo.startsWith(t('Удалённо'));
  const sub = [geo, remote ? '' : format].filter(Boolean).join(' · ');
  const places = remote ? undefined : cluster.places;
  return (
    <section className="lead vd-lead v4-head" aria-labelledby="vc-title">
      <p className="v4-coname">
        {companyPath ? (
          <Link className="v4-co-a" to={companyPath}>
            <Icon name="building" />
            {cluster.canonicalCompany}
          </Link>
        ) : (
          <span className="v4-co-a">
            <Icon name="building" />
            {cluster.canonicalCompany?.trim() || NO_COMPANY}
          </span>
        )}
      </p>
      <p className="v4-co-sub">
        {places ? (
          <>
            <CityPick vacancyId={cluster.id} places={places} />
            {format ? ` · ${format}` : ''}
          </>
        ) : (
          sub
        )}
      </p>
      <h2
        className={cluster.canonicalTitle.length > LONG_TITLE ? 'lead-title is-long' : 'lead-title'}
        id="vc-title"
      >
        {cluster.canonicalTitle}
      </h2>
      {save ? <SaveButton {...save} mobile /> : null}
    </section>
  );
}
