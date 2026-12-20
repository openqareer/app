import { t } from '../../../../shared/i18n/t';
import { useEffect, useId, useState } from 'react';
import { useVoiceInput } from '../voice/useVoiceInput';
import { Icon, useToast } from '../kit';
import { recordingTime } from './skillCheckModel';

export interface SkillAnswerFieldProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly disabled?: boolean;
  /** 1440 (career-skills.html): диктовка подписанной кнопкой под полем; без него — поле 390. */
  readonly desk?: boolean;
}

/** Диктовка ответа: сказанное дописывается к тексту; отказ микрофона на 390 стоит строкой. */
function useAnswerDictation({ value, onChange, desk }: SkillAnswerFieldProps) {
  const dictation = useVoiceInput(onChange);
  const toast = useToast();
  useEffect(() => {
    const denied = desk && dictation.denied ? t('Нет доступа к микрофону') : null;
    const text = denied ?? dictation.notice;
    if (text) toast.show({ text });
  }, [desk, dictation.denied, dictation.notice, toast]);
  const { supported, settling } = dictation;
  const recording = dictation.recording || settling;
  const starting = dictation.starting ?? false;
  // Пока ждём микрофон, повторное нажатие не открывает вторую запись.
  const toggle = () => {
    if (starting) return;
    if (recording) dictation.stop();
    else dictation.start(value);
  };
  const noMic = dictation.denied || dictation.failure === 'mic';
  return { supported, recording, settling, starting, noMic, toggle };
}

function DeskField(props: SkillAnswerFieldProps) {
  const id = useId();
  const voice = useAnswerDictation(props);
  return (
    <div className="field">
      <label htmlFor={id}>{t('Ваш ответ')}</label>
      <div className="fld-mic">
        <textarea
          id={id}
          rows={6}
          value={props.value}
          disabled={props.disabled}
          onChange={(event) => props.onChange(event.target.value)}
        />
      </div>
      {voice.supported ? (
        <button
          className={`btn ${voice.recording ? 'is-line is-rec' : 'is-quiet'} sk-mic`}
          type="button"
          onClick={voice.toggle}
        >
          {voice.recording ? null : <Icon name="mic" />}
          {voice.recording ? t('Остановить запись') : t('Надиктовать')}
        </button>
      ) : null}
    </div>
  );
}

function RecordingCard({ onStop }: { readonly onStop: () => void }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div className="skm-card skm-rec">
      <p>
        <span aria-hidden="true" />
        <b>{t('Запись · {time}', { time: recordingTime(seconds) })}</b>
      </p>
      <button className="btn" type="button" onClick={onStop}>
        {t('Остановить запись')}
      </button>
    </div>
  );
}

/** 390: поле с подсказкой внутри и микрофоном в углу; запись и отказ — карточками под ним. */
function PhoneField(props: SkillAnswerFieldProps) {
  const id = useId();
  const voice = useAnswerDictation(props);
  return (
    <>
      <div className="skm-ans">
        <label className="vh" htmlFor={id}>
          {t('Ваш ответ')}
        </label>
        <textarea
          id={id}
          placeholder={t('Ваш ответ')}
          value={props.value}
          disabled={props.disabled}
          onChange={(event) => props.onChange(event.target.value)}
        />
        {voice.supported && !voice.recording ? (
          <button
            className="skm-mic"
            type="button"
            aria-label={t('Надиктовать')}
            disabled={props.disabled || voice.starting}
            onClick={voice.toggle}
          >
            <Icon name="mic" />
          </button>
        ) : null}
      </div>
      {voice.settling ? (
        <div className="skm-card" role="status">
          <p>{t('Расшифровываем…')}</p>
        </div>
      ) : voice.recording ? (
        <RecordingCard onStop={voice.toggle} />
      ) : null}
      {voice.noMic ? (
        <div className="skm-card skm-err">
          <Icon name="micoff" />
          <p>{t('Нет доступа к микрофону. Разрешите его или напишите ответ.')}</p>
        </div>
      ) : null}
    </>
  );
}

/** Поле ответа с диктовкой. */
export function SkillAnswerField(props: SkillAnswerFieldProps) {
  return props.desk ? <DeskField {...props} /> : <PhoneField {...props} />;
}
