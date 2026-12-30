import { placeLabel } from '../../../../i18n/placeLabel';
import { t } from '../../../../../../shared/i18n/t';
import { useState } from 'react';
import type { OwnVacancyDetail } from '../../../../../../shared/b640OwnVacancy';
import { workFormatLabel } from '../../../../../../shared/vacancyWorkFormat';
import { Dialog, Icon } from '../../../kit';
import { useB640Title } from '../../../kit/useB640Title';
import type { useLoad } from '../../../today/useLoad';
import { NO_COMPANY } from '../../companyPath';
import { safeHttpUrl } from '../../format';
import { OwnRequirements, OwnTextBody } from '../../list/OwnDetailParts';
import { OwnApply } from '../OwnApply';
import { BackLink } from './BackLink';
import { ErrorRow, Skeleton } from './parts';
import './desktop.css';

function placeLine({ location, workFormat }: OwnVacancyDetail): string {
  const format = workFormat ? (workFormatLabel(workFormat) ?? '') : '';
  return [location ? placeLabel(location) : '', format.toLocaleLowerCase('ru')]
    .filter(Boolean)
    .join(', ');
}

function Card({ detail }: { readonly detail: OwnVacancyDetail }) {
  const [text, setText] = useState(false);
  const url = safeHttpUrl(detail.url);
  const place = placeLine(detail);
  useB640Title(detail.title);
  return (
    <>
      <section className="vc2-card vc2-head" aria-labelledby="vc-title">
        <h2 id="vc-title">{detail.title}</h2>
        <p className="vc2-co">
          {[detail.company?.trim() || NO_COMPANY, place].filter(Boolean).join(' · ')}
        </p>
      </section>
      <section className="vc2-card vc2-notice">
        <p>
          <b>{t('Сравнение с одной вакансией')}</b>
          {t('Это не оценка рынка: процент считаем только по этому тексту.')}
        </p>
        <div className="vc2-own">
          {url ? (
            <a
              className="btn is-quiet vc2-src"
              href={url}
              target="_blank"
              rel="noopener noreferrer"
            >
              <Icon name="out" />
              {t('Открыть на сайте')}
            </a>
          ) : null}
          <OwnApply vacancy={detail} className={url ? 'btn is-quiet' : 'btn is-primary'} />
          <button className="btn is-quiet" type="button" onClick={() => setText(true)}>
            {t('Текст вакансии')}
          </button>
        </div>
      </section>
      <section className="vc2-card">
        <OwnRequirements fit={detail.fit} folded />
      </section>
      <Dialog
        open={text}
        onClose={() => setText(false)}
        title={t('Текст вакансии')}
        className="v4-text-dlg"
      >
        <OwnTextBody text={detail.text} />
      </Dialog>
    </>
  );
}

/** Своя вакансия кандидата на широком экране: та же колонка, что у карточки g16. */
export function DesktopOwnCard({
  load,
}: {
  readonly load: ReturnType<typeof useLoad<OwnVacancyDetail>>;
}) {
  return (
    <div className="page vc2" data-b640-node="v04" data-b640-section="vacancies">
      <BackLink />
      <div className="vc2-grid">
        <div className="vc2-col">
          {load.state === 'loading' ? <Skeleton label={t('Загружаем вакансию')} /> : null}
          {load.state === 'error' ? (
            <section className="vc2-card">
              <ErrorRow text={t('Не удалось открыть вакансию.')} onRetry={load.retry} />
            </section>
          ) : null}
          {load.state === 'ready' ? <Card detail={load.data} /> : null}
        </div>
      </div>
    </div>
  );
}
