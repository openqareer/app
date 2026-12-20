import { t } from '../../../../shared/i18n/t';
import { Button } from '../kit/Button';
import { Dialog } from '../kit/Dialog';

interface ReplaceConfirmProps {
  /** Мест работы в профиле; `null` — окно закрыто. */
  readonly places: number | null;
  /** Откуда новые данные: слово в заголовке и тексте. По умолчанию из файла. */
  readonly from?: 'файла' | 'конструктора';
  readonly onCancel: () => void;
  readonly onReplace: () => void;
}

/** Окно «Опыт уже есть: заменить?» (today-start.html): замену подтверждает кандидат. */
export function ReplaceConfirm({
  places,
  from = 'файла',
  onCancel,
  onReplace,
}: ReplaceConfirmProps) {
  return (
    <Dialog
      open={places !== null}
      onClose={onCancel}
      title={
        from === 'файла'
          ? t('Заменить профиль данными из файла?')
          : t('Заменить профиль данными из конструктора?')
      }
      footer={
        <>
          <Button variant="quiet" icon="close" onClick={onCancel}>
            {t('Отмена')}
          </Button>
          <Button variant="danger" icon="upload" onClick={onReplace}>
            {t('Заменить профиль')}
          </Button>
        </>
      }
    >
      <p className="mod-text">
        {places
          ? `${t(
              'В профиле уже {places, plural, one {# место работы} few {# места работы} many {# мест работы} other {# места работы}}.',
              { places },
            )} `
          : ''}
        {from === 'файла'
          ? t('Из файла возьмём места работы и навыки, а правки, сделанные вручную, заменятся.')
          : t(
              'Из конструктора возьмём места работы и навыки, а правки, сделанные вручную, заменятся.',
            )}
      </p>
    </Dialog>
  );
}
