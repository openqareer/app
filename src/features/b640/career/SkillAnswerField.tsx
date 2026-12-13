import { useEffect, useId } from 'react';
import { useVoiceInput } from '../voice/useVoiceInput';
import { Icon, InfoTip, useToast } from '../kit';

const TIP = 'Ответ остаётся у вас — в профиль попадёт только итог.';

export interface SkillAnswerFieldProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly disabled?: boolean;
  /** 1440 (career-skills.html): диктовка подписанной кнопкой под полем, без значка «i». */
  readonly desk?: boolean;
  /** 390 (career-skills.html, m-view): подпись скрыта, значок диктовки в углу поля. */
  readonly mobile?: boolean;
}

/** Диктовка: сказанное дописывается к тексту; уведомления — тостом. */
function useDictation(value: string, onChange: (value: string) => void) {
  const dictation = useVoiceInput(onChange);
  const toast = useToast();
  useEffect(() => {
    const text = dictation.denied ? 'Нет доступа к микрофону' : dictation.notice;
    if (text) toast.show({ text });
  }, [dictation.denied, dictation.notice, toast]);
  const recording = dictation.recording || dictation.settling;
  return {
    supported: dictation.supported,
    recording,
    label: recording ? 'Остановить запись' : 'Надиктовать',
    toggle: () => (recording ? dictation.stop() : dictation.start(value)),
  };
}

function StopRecording({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button className="btn is-line sk-stop" type="button" onClick={onClick}>
      {label}
    </button>
  );
}

function MobileField({ value, onChange, disabled }: SkillAnswerFieldProps) {
  const id = useId();
  const mic = useDictation(value, onChange);
  return (
    <div className="sk-m-ans">
      <label className="vh" htmlFor={id}>
        Ваш ответ
      </label>
      <textarea
        id={id}
        rows={6}
        placeholder="Ваш ответ"
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      />
      {mic.supported && !mic.recording ? (
        <button
          className="icon-btn sk-m-mic"
          type="button"
          aria-label={mic.label}
          onClick={mic.toggle}
        >
          <Icon name="mic" />
        </button>
      ) : null}
      {mic.recording ? <StopRecording onClick={mic.toggle} label={mic.label} /> : null}
    </div>
  );
}

/** Поле ответа с диктовкой. */
export function SkillAnswerField(props: SkillAnswerFieldProps) {
  const { value, onChange, disabled, desk, mobile } = props;
  const id = useId();
  const mic = useDictation(value, onChange);
  if (mobile) return <MobileField {...props} />;
  return (
    <div className="field">
      <label htmlFor={id}>
        Ваш ответ
        {desk ? null : <InfoTip label="Пояснение" text={TIP} />}
      </label>
      <div className="fld-mic">
        <textarea
          id={id}
          rows={desk ? 6 : undefined}
          value={value}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
        />
        {mic.supported && !desk ? (
          <button
            className={mic.recording ? 'icon-btn mic-btn is-rec' : 'icon-btn mic-btn'}
            type="button"
            aria-label={mic.label}
            onClick={mic.toggle}
          >
            <Icon name="mic" />
          </button>
        ) : null}
      </div>
      {mic.supported && desk && !mic.recording ? (
        <button className="btn is-quiet sk-mic" type="button" onClick={mic.toggle}>
          <Icon name="mic" />
          {mic.label}
        </button>
      ) : null}
      {desk && mic.recording ? <StopRecording onClick={mic.toggle} label={mic.label} /> : null}
    </div>
  );
}
