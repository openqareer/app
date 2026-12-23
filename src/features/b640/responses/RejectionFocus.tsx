import { t } from '../../../../shared/i18n/t';
import { Icon, Link, useIsMobile } from '../kit';
import { buildNodePath } from '../routes';
import type { ListedResponse } from './model/responseList';
import { longDate } from './model/responseRow';
import { RejectionReasonForm } from './RejectionReasonForm';
import { ResponsesTabs } from './ResponsesTabs';

interface RejectionFocusProps {
  readonly nodeCode: string;
  readonly item: ListedResponse;
}

/** g22o: «чего не хватило» по одному отказу, с возвратом к разбору. */
export function RejectionFocus({ nodeCode, item }: RejectionFocusProps) {
  const { application, row } = item;
  const mobile = useIsMobile();
  return (
    <div className="page rv-focus" data-b640-node={nodeCode} data-b640-section="responses">
      {mobile ? <ResponsesTabs /> : null}
      <section className={mobile ? 'ot-m-card' : 'rv-card rv-one'} aria-labelledby="ok-title">
        <Link className={mobile ? 'row-act' : 'btn is-quiet rv-back'} to={buildNodePath('o07')}>
          <Icon name="left" />{t('К разбору')}
        </Link>
        <h2 id="ok-title">{row.role}</h2>
        <p className="rv-sub">
          {t('{company} · отказ {date}', {
            company: row.company,
            date: longDate(application.stageChangedAt) ?? '',
          })}
        </p>
        <RejectionReasonForm key={application.id} applicationId={application.id} focus />
      </section>
    </div>
  );
}
