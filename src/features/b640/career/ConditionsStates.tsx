import { t } from '../../../../shared/i18n/t';
import { Icon } from '../kit';

/** Состояния условий на 390 (макет career-conditions#sostoyaniya). */
export function ConditionsError(props: { readonly text: string; readonly onRetry: () => void }) {
  return (
    <div className="cc-state cc-err" role="alert">
      <p>
        <Icon name="warn" />
        {props.text}
      </p>
      <button className="btn" type="button" onClick={props.onRetry}>
        {t('Повторить')}
      </button>
    </div>
  );
}

export function ConditionsLoading() {
  return (
    <div className="cc-state cc-wait" aria-busy="true">
      <p role="status">{t('Загружаем условия поиска')}</p>
      <div className="cc-skel" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
    </div>
  );
}

export function ConditionsToast(props: { readonly onUndo: () => void }) {
  return (
    <div className="cc-toast">
      <span role="status">{t('Сохранено. Подборка обновится')}</span>
      <button className="btn" type="button" onClick={props.onUndo}>
        {t('Вернуть прежнее')}
      </button>
    </div>
  );
}
