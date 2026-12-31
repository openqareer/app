import { useEffect, useRef } from 'react';
import {
  FORM_ANSWER_KEYS,
  type FormAnswerKey,
  type FormAnswers,
} from '../../../../shared/formAnswers';
import { t } from '../../../../shared/i18n/t';
import { SegControl } from '../kit';

const questionOf = (key: FormAnswerKey): string => {
  switch (key) {
    case 'background':
      return t('Можно проверить вашу биографию и запросить отзыв у прежних работодателей?');
    case 'companyRules':
      return t('Принимаете правила компании и неразглашение на время отбора?');
    case 'arbitration':
      return t('Согласны решать споры с работодателем в арбитраже, а не в суде?');
    case 'adult':
      return t('Вам есть 18 лет?');
    case 'sms':
      return t('Можно присылать вам SMS об отклике?');
  }
};

interface FormAnswerFieldsProps {
  readonly id: string;
  readonly answers: FormAnswers;
  readonly onChange: (answers: FormAnswers) => void;
  /** Открыто кнопкой «Ответить»: лист прокручен к первому вопросу без ответа. */
  readonly startAtOpen: boolean;
}

const valueOf = (answer: boolean | undefined): 'yes' | 'no' | '' => {
  if (answer === undefined) return '';
  return answer ? 'yes' : 'no';
};

/** B1012: вопросы форм, на которые кандидат отвечает один раз. */
export function FormAnswerFields({ id, answers, onChange, startAtOpen }: FormAnswerFieldsProps) {
  const block = useRef<HTMLElement>(null);
  const first = useRef(
    startAtOpen ? FORM_ANSWER_KEYS.find((key) => answers[key] === undefined) : undefined,
  );

  useEffect(() => {
    const key = first.current;
    if (!key) return undefined;
    // Окно сначала ставит фокус на себя: к вопросу переходим следующим кадром.
    const frame = requestAnimationFrame(() => {
      const field = block.current?.querySelector<HTMLElement>(`[data-answer="${key}"]`);
      field?.scrollIntoView({ block: 'start' });
      field?.querySelector('input')?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <section className="au3-ans" aria-labelledby={`${id}-ans`} ref={block}>
      <h3 id={`${id}-ans`}>{t('Ответы для форм работодателей')}</h3>
      {FORM_ANSWER_KEYS.map((key) => (
        <fieldset className="au3-f" key={key} data-answer={key}>
          <legend className="au3-l">{questionOf(key)}</legend>
          <SegControl<'yes' | 'no' | ''>
            label={questionOf(key)}
            name={`${id}-ans-${key}`}
            value={valueOf(answers[key])}
            options={[
              { value: 'yes', label: t('Да') },
              { value: 'no', label: t('Нет') },
            ]}
            onChange={(value) => onChange({ ...answers, [key]: value === 'yes' })}
          />
        </fieldset>
      ))}
    </section>
  );
}
