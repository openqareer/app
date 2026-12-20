import { t } from '../../../../shared/i18n/t';
import { dayMonth, isRussianInterface } from '../../../../shared/i18n/dates';
import type {
  CareerDiaryAdaptationDetails,
  CareerDiaryAdaptationStageId,
  CareerDiaryAdaptationStageView,
  CareerDiaryAdaptationStepId,
  CareerDiaryAdaptationStepView,
  CareerDiaryAdaptationTask,
  CareerDiaryProgress,
} from '../../../../shared/careerDiaryCards';
import type { CareerDiaryDay30Check } from '../../../../shared/careerDiaryCheckpoints';
import type { CareerDiaryPeopleMap } from '../../../../shared/careerDiaryPeople';

const DAY_MS = 86_400_000;

/** «1 человек», «2 человека», «18 человек». */
export function peopleCount(count: number): string {
  return t('{count, plural, one {# человек} few {# человека} many {# человек} other {# человека}}', { count });
}

/** «1 декабря» из `ГГГГ-ММ-ДД`. */
export function dayLabel(iso: string): string {
  return dayMonth(new Date(`${iso.slice(0, 10)}T00:00:00.000Z`), 'long', 'UTC');
}

export function addDays(iso: string, days: number): string {
  return new Date(Date.parse(`${iso}T00:00:00.000Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** «14–30 ноября» или «28 ноября – 13 декабря». */
export function rangeLabel(from: string, to: string): string {
  const fromDay = Number(from.slice(8, 10));
  if (isRussianInterface() && from.slice(0, 7) === to.slice(0, 7))
    return `${fromDay}–${dayLabel(to)}`;
  return `${dayLabel(from)} – ${dayLabel(to)}`;
}

/** Дни шагов от дня выхода: до выхода — 17 дней перед ним, первые две недели — дни 1–13. */
export const STEP_SPAN: Readonly<
  Partial<Record<CareerDiaryAdaptationStepId, readonly [number, number]>>
> = {
  before_start: [-17, -1],
  first_two_weeks: [0, 12],
};

export const STEP_TITLE: Readonly<Record<CareerDiaryAdaptationStepId, string>> = {
  before_start: t('До выхода'),
  first_two_weeks: t('Первые две недели'),
  first_meeting: t('Первая встреча с руководителем'),
  people_map: t('Карта людей'),
  day_30_check: t('Проверка на 30-й день'),
  settling: t('Обустройство'),
};

export const STEP_HEADING: Readonly<Partial<Record<CareerDiaryAdaptationStepId, string>>> = {
  before_start: t('До выхода: что уточнить и с чем прийти'),
  first_two_weeks: t('Первые две недели: доступы, команда, встречи'),
  settling: t('Обустройство: документы и банк'),
};

const STEP_ABOUT: Readonly<Partial<Record<CareerDiaryAdaptationStepId, string>>> = {
  before_start: t('вопросы HR и руководителю, план первой недели'),
  first_two_weeks: t('доступы, знакомство, встречи один на один'),
  first_meeting: t('ожидания и критерии 90 дней'),
  settling: t('документы и банк'),
};

const STAGE_DAY: Readonly<Record<CareerDiaryAdaptationStageId, string>> = {
  prep: t('До выхода'),
  days_1_30: t('К 30-му дню'),
  days_31_60: t('К 60-му дню'),
  days_61_90: t('К 90-му дню'),
};

export const PROGRESS_TAG: Readonly<Record<CareerDiaryProgress, readonly [string, string]>> = {
  done: ['ok', t('готово')],
  active: ['part', t('в работе')],
  ahead: ['miss', t('впереди')],
};
export const STEP_TAG: Readonly<Record<CareerDiaryProgress, readonly [string, string]>> = {
  done: ['ok', t('пройдено')],
  active: ['part', t('идёт')],
  ahead: ['miss', t('впереди')],
};

/** Метка шага; сигнал проверки на 30-й день виден и в списке шагов. */
export function stepTag(
  step: CareerDiaryAdaptationStepView,
  check: CareerDiaryDay30Check | null,
): readonly [string, string] {
  if (step.id === 'day_30_check' && step.status !== 'ahead' && check?.signal) {
    return ['part', t('есть сигнал')];
  }
  return STEP_TAG[step.status];
}

export function stageTitle(stage: CareerDiaryAdaptationStageView): string {
  return stage.title ? `${STAGE_DAY[stage.stage]}: ${stage.title}` : STAGE_DAY[stage.stage];
}

export function stageSub(stage: CareerDiaryAdaptationStageView): string {
  return t('Задачи · {tasksDone} из {tasksTotal}', { tasksDone: stage.tasksDone, tasksTotal: stage.tasksTotal });
}

/** Заголовок экрана d01: день на новом месте и цель текущего этапа. */
export function dayHeading(
  dayNumber: number,
  stages: readonly CareerDiaryAdaptationStageView[],
): string {
  if (dayNumber <= 0) return dayNumber === 0 ? t('Выход завтра') : t('До выхода {days} дн.', { days: -dayNumber });
  const day = Math.min(dayNumber, 90);
  const current = stages.find((stage) => stage.status === 'active' && stage.stage !== 'prep');
  return current?.title ? t('День {day} из 90. Цель: {title}', { day, title: current.title }) : t('День {day} из 90', { day });
}

/** Срок в целых месяцах («3 месяца»); даты не на одном числе — не называем. */
function probationMonths(startDate: string | undefined, endsOn: string): number {
  if (!startDate || startDate.slice(8, 10) !== endsOn.slice(8, 10)) return 0;
  const index = (date: string) => Number(date.slice(0, 4)) * 12 + Number(date.slice(5, 7));
  return Math.max(index(endsOn) - index(startDate), 0);
}

export function probationLine(
  details: Pick<CareerDiaryAdaptationDetails, 'probation'> & { readonly startDate?: string },
): string | null {
  const { endsOn, reviewer } = details.probation;
  if (!endsOn) return null;
  const day = dayLabel(endsOn);
  const months = probationMonths(details.startDate, endsOn);
  if (months && reviewer)
    return t(
      'Решение по испытательному сроку ({months, plural, one {# месяц} few {# месяца} many {# месяцев} other {# месяца}}): {day}; оценивает {reviewer}.',
      { months, day, reviewer },
    );
  if (months)
    return t(
      'Решение по испытательному сроку ({months, plural, one {# месяц} few {# месяца} many {# месяцев} other {# месяца}}): {day}.',
      { months, day },
    );
  return reviewer
    ? t('Решение по испытательному сроку: {day}; оценивает {reviewer}.', { day, reviewer })
    : t('Решение по испытательному сроку: {day}.', { day });
}

/** Строка под шагом в списке «Адаптация по шагам». */
export function stepSub(
  step: CareerDiaryAdaptationStepView,
  details: Pick<CareerDiaryAdaptationDetails, 'firstMeeting' | 'relocated'>,
  people: CareerDiaryPeopleMap | null,
  check: CareerDiaryDay30Check | null = null,
): string {
  if (step.id === 'day_30_check' && check) {
    const signal = step.status !== 'ahead' && check.signal;
    return signal ? `${dayLabel(check.dueOn)} · ${t('1 сигнал')}` : dayLabel(check.dueOn);
  }
  if (step.id === 'people_map') {
    if (!people || people.total === 0) return t('с кем и как часто встречаться');
    return mapSummary(people);
  }
  if (step.id === 'first_meeting' && details.firstMeeting?.heldOn) {
    return `${dayLabel(details.firstMeeting.heldOn)} · ${STEP_ABOUT.first_meeting}`;
  }
  if (step.id === 'settling' && details.relocated !== null) {
    return `${details.relocated ? t('был переезд') : t('переезда не было')} · ${STEP_ABOUT.settling}`;
  }
  return STEP_ABOUT[step.id] ?? '';
}

/** «18 человек · 4 без встречи». */
export function mapSummary({ total, withoutMeeting }: CareerDiaryPeopleMap): string {
  return `${peopleCount(total)} · ${t('{withoutMeeting} без встречи', { withoutMeeting })}`;
}

/** Строка задачи: срок и отметка о выполнении. */
export function taskWhen(task: CareerDiaryAdaptationTask): string {
  const due = t('до {day}', { day: dayLabel(task.dueDate) });
  return task.completed ? `${due} · ${t('готово')}` : due;
}

/** Этап плана по дате задачи, как у сервера. */
export function stageForDate(startDate: string, date: string): CareerDiaryAdaptationStageId {
  const day = Math.round((Date.parse(date) - Date.parse(startDate)) / DAY_MS) + 1;
  if (day <= 0) return 'prep';
  if (day <= 30) return 'days_1_30';
  return day <= 60 ? 'days_31_60' : 'days_61_90';
}
