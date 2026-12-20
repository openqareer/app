import { t } from '../../../../shared/i18n/t';
import { useState } from 'react';
import {
  rejectionStepKey,
  type RejectionRecommendation,
  type RejectionReview,
  type RejectionStepMark,
} from '../../../../shared/rejectionReview';
import { useToast } from '../kit';
import { saveStepMark } from './data/rejectionReviewApi';
import { withMarks, type StepMarks } from './model/stepMarks';

export type MarkStep = (step: RejectionRecommendation, mark: RejectionStepMark) => void;

/** o07: отметки по рекомендациям — сразу на экране, запись в фоне, «Отменить» в тосте. */
export function useStepMarks(review: RejectionReview) {
  const [marks, setMarks] = useState<StepMarks>(review.marks ?? {});
  const toast = useToast();

  function put(key: string, mark: RejectionStepMark | null, before: StepMarks) {
    const { [key]: _dropped, ...rest } = before;
    setMarks(mark ? { ...rest, [key]: mark } : rest);
    return saveStepMark(key, mark).catch(() => {
      setMarks(before);
      toast.show({ text: t('Отметка не сохранилась. Повторите.') });
      throw new Error('step_mark_failed');
    });
  }

  const mark: MarkStep = (step, value) => {
    const key = rejectionStepKey(step);
    const before = marks;
    put(key, value, before)
      .then(() =>
        toast.show({
          text: value === 'done' ? t('Отмечено: готово') : t('Отмечено: не подходит'),
          undo: {
            label: t('Отменить'),
            onUndo: () => void put(key, null, before).catch(() => undefined),
          },
        }),
      )
      .catch(() => undefined);
  };

  return { shown: withMarks(review, marks), mark };
}

export function MarkButtons({
  step,
  onMark,
}: {
  readonly step: RejectionRecommendation;
  readonly onMark: MarkStep;
}) {
  return (
    <>
      <button className="btn is-quiet" type="button" onClick={() => onMark(step, 'done')}>
        {t('Готово')}
      </button>
      <button className="btn is-quiet" type="button" onClick={() => onMark(step, 'unfit')}>
        {t('Не подходит')}
      </button>
    </>
  );
}
