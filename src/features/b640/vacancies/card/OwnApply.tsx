import { useState, type ReactElement } from 'react';
import { t } from '../../../../../shared/i18n/t';
import type { OwnVacancy } from '../../../../../shared/b640OwnVacancy';
import { Icon, StatusLine } from '../../kit';
import { appliedOn, useVacancyLinks } from '../vacancyLinks';
import { AppliedLink } from './AppliedLink';

interface OwnApplyProps {
  readonly vacancy: OwnVacancy;
  readonly className: string;
  /** На 390 кнопка стоит в половину ширины: подпись короткая. */
  readonly short?: boolean;
  /** Ссылки на сайт нет — отметка становится главной кнопкой на всю ширину. */
  readonly mainClassName?: string | undefined;
}

/**
 * B966: отклик со своей вакансии. Приложение за кандидата на этот сайт не откликается, поэтому
 * здесь отметка об отправке, а у отправленного — ссылка на отклик.
 */
export function OwnApply({ vacancy, className, mainClassName, short }: OwnApplyProps) {
  const links = useVacancyLinks();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const existing = links.byCluster.get(vacancy.id);
  const buttonClass = mainClassName ? `${className} is-primary` : className;
  if (existing && appliedOn(existing)) {
    return wrap(<AppliedLink responseId={existing.id} className={buttonClass} />, mainClassName);
  }
  const mark = () => {
    setBusy(true);
    setFailed(false);
    links
      .markOwnApplied(vacancy, new Date().toISOString())
      .catch(() => setFailed(true))
      .finally(() => setBusy(false));
  };
  return (
    <>
      {wrap(
        <button
          className={buttonClass}
          type="button"
          disabled={busy || links.loading}
          onClick={mark}
        >
          <Icon name="checkc" />
          {short ? t('Отправлено') : t('Отметить отправленным')}
        </button>,
        mainClassName,
      )}
      {failed ? <StatusLine state="err" text={t('Отметка не сохранилась. Повторите.')} /> : null}
    </>
  );
}

function wrap(control: ReactElement, mainClassName: string | undefined) {
  return mainClassName ? <div className={`actions ${mainClassName}`}>{control}</div> : control;
}
