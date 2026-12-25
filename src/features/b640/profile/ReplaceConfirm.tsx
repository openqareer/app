import { t } from '../../../../shared/i18n/t';
import { Button } from '../kit/Button';
import { Dialog } from '../kit/Dialog';

interface ReplaceConfirmProps {
  /** Мест работы в профиле; `null` — окно закрыто. */
  readonly places: number | null;
  /** Откуда новые данные: слово в заголовке и тексте. По умолчанию из файла. */
  readonly from?: 'file' | 'builder';
  readonly onCancel: () => void;
  readonly onReplace: () => void;
}

/** Файл заменяет профиль, конструктор его дополняет (B958). */
function wording(from: 'file' | 'builder', places: number | null) {
  if (from === 'builder') {
    return {
      title: t('Дополнить профиль?'),
      action: t('Дополнить профиль'),
      text: places
        ? t(
            'В профиле уже {places, plural, one {# место работы, оно останется} few {# места работы, они останутся} many {# мест работы, они останутся} other {# места работы, они останутся}}. Из конструктора добавим новое и обновим совпавшее.',
            { places },
          )
        : t('Данные профиля останутся. Из конструктора добавим новое и обновим совпавшее.'),
    };
  }
  const known = places
    ? `${t(
        'В профиле уже {places, plural, one {# место работы} few {# места работы} many {# мест работы} other {# места работы}}.',
        { places },
      )} `
    : '';
  return {
    title: t('Заменить профиль данными из файла?'),
    action: t('Заменить профиль'),
    text: `${known}${t('Из файла возьмём места работы и навыки, а правки, сделанные вручную, заменятся.')}`,
  };
}

/** Окно «Опыт уже есть» (today-start.html): запись в заполненный профиль подтверждает кандидат. */
export function ReplaceConfirm({
  places,
  from = 'file',
  onCancel,
  onReplace,
}: ReplaceConfirmProps) {
  const { title, action, text } = wording(from, places);
  return (
    <Dialog
      open={places !== null}
      onClose={onCancel}
      title={title}
      footer={
        <>
          <Button variant="quiet" icon="close" onClick={onCancel}>
            {t('Отмена')}
          </Button>
          {/* Красная — только там, где данные заменяются: дополнение ничего не удаляет. */}
          <Button
            variant={from === 'builder' ? 'primary' : 'danger'}
            icon="upload"
            onClick={onReplace}
          >
            {action}
          </Button>
        </>
      }
    >
      <p className="mod-text">{text}</p>
    </Dialog>
  );
}
