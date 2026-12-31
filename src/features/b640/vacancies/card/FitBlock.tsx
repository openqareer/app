import { t } from '../../../../../shared/i18n/t';
import type { VacancyFitView } from '../../../../../shared/vacancyFit';
import { vacancyFitPercent, vacancyFitTier } from '../../../../../shared/vacancyFitPercent';
import { rich } from '../../../i18n/rich';
import { Icon } from '../../kit';
import { BarPart } from '../Bar';
import { closedConditionText } from '../list/ownNoScore';
import type { FitBlockState } from './fitRows';
import { FitWhy } from './FitWhy';

export interface FitBlockProps {
  readonly state: FitBlockState;
  readonly view: VacancyFitView | undefined;
  readonly onRetry: () => void;
  /** v04f: риск страны для окна «Почему». */
  readonly risk?: string;
}

function Counting() {
  return (
    <div className="v4-fit is-busy" role="status" aria-busy="true">
      <span className="v4-fit-n">{t('Считаем совпадение…')}</span>
      <span className="v4-fit-bar is-skel" aria-hidden="true" />
      <span className="v4-fit-slot" aria-hidden="true" />
    </div>
  );
}

function Failed({ onRetry }: { readonly onRetry: () => void }) {
  return (
    <div className="v4-fit is-err" role="alert">
      <span className="v4-fit-n">
        <Icon name="warn" />
        {t('Не удалось посчитать совпадение')}
      </span>
      <button
        className="btn is-sm v4-retry"
        type="button"
        aria-label={t('Повторить')}
        onClick={onRetry}
      >
        <Icon name="refresh" />
        <span className="v4-lbl">{t('Повторить')}</span>
      </button>
    </div>
  );
}

function NoProfile() {
  return (
    <div className="v4-none" role="note">
      <p className="v4-none-t">{t('Нет профиля')}</p>
      <p className="v4-none-x">{t('Загрузите резюме — посчитаем совпадение.')}</p>
    </div>
  );
}

function NoPercent({ view }: { readonly view: VacancyFitView | undefined }) {
  const reason = closedConditionText(view) ?? t('Мало требований для расчёта');
  return (
    <div className="v4-none" role="note">
      <p className="v4-none-t">{view?.textHidden ? t('Текст вакансии скрыт') : reason}</p>
    </div>
  );
}

function Counted({ view, risk }: { readonly view: VacancyFitView; readonly risk?: string }) {
  const percent = vacancyFitPercent(view) ?? 0;
  const tone = `is-${vacancyFitTier(percent)}`;
  return (
    <div className="v4-fit">
      <span className="v4-fit-n num">
        {rich(t('Совпадение <n>{percent} %</n>', { percent }), {
          n: (text) => <span className={`vt-tone ${tone}`}>{text}</span>,
        })}
      </span>
      <span className="v4-fit-bar" role="img" aria-label={t('Совпадение {percent} %', { percent })}>
        <BarPart className={tone} size={percent} />
      </span>
      <FitWhy percent={percent} view={view} risk={risk} />
    </div>
  );
}

/** Совпадение с профилем во всех состояниях: считаем, не вышло, нет профиля, мало требований, число. */
export function FitBlock({ state, view, onRetry, risk }: FitBlockProps) {
  if (state === 'busy') return <Counting />;
  if (state === 'err') return <Failed onRetry={onRetry} />;
  if (state === 'none') return <NoProfile />;
  if (state === 'few' || !view) return <NoPercent view={view} />;
  return <Counted view={view} risk={risk} />;
}
