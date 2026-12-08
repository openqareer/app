import { pluralRu } from '../../../../shared/pluralRu';
import { Button } from '../kit/Button';
import { Dialog } from '../kit/Dialog';

interface ReplaceConfirmProps {
  /** Мест работы в профиле; `null` — окно закрыто. */
  readonly places: number | null;
  readonly onCancel: () => void;
  readonly onReplace: () => void;
}

/** Окно «Опыт уже есть: заменить?» (today-start.html): замену подтверждает кандидат. */
export function ReplaceConfirm({ places, onCancel, onReplace }: ReplaceConfirmProps) {
  const count = places
    ? `В профиле уже ${pluralRu(places, ['место работы', 'места работы', 'мест работы'])}. `
    : '';
  return (
    <Dialog
      open={places !== null}
      onClose={onCancel}
      title="Заменить профиль данными из файла?"
      footer={
        <>
          <Button variant="quiet" icon="close" onClick={onCancel}>
            Отмена
          </Button>
          <Button variant="danger" icon="upload" onClick={onReplace}>
            Заменить профиль
          </Button>
        </>
      }
    >
      <p className="mod-text">
        {count}Из файла возьмём места работы и навыки, а правки, сделанные вручную, заменятся.
      </p>
    </Dialog>
  );
}
