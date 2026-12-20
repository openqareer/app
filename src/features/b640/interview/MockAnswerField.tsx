import { t } from '../../../../shared/i18n/t';
import { VOICE_FAILURE_TEXT } from '../voice/failureText';
import type { VoiceInput } from '../voice/useVoiceInput';
import { Button, Icon, StatusLine } from '../kit';
import { useMockupLayout } from '../companies/useMockupLayout';
import './states-390.css';

/** Тексты галереи g24 на 390. */
const NARROW_FAILURE_TEXT: typeof VOICE_FAILURE_TEXT = {
  ...VOICE_FAILURE_TEXT,
  mic: t('Нет доступа к микрофону. Разрешите его в настройках или ответьте текстом.'),
  speech: t('Не расслышали. Скажите ещё раз или ответьте текстом.'),
};

export interface MockAnswerFieldProps {
  readonly text: string;
  readonly readOnly: boolean;
  readonly empty: boolean;
  readonly dictation: VoiceInput;
  readonly onChange: (text: string) => void;
  /** Ответ уже разобран (поле только для чтения): микрофон начинает ответ заново. */
  readonly onRedo?: () => void;
}

function MicButton({
  text,
  dictation,
  onRedo,
}: {
  readonly text: string;
  readonly dictation: VoiceInput;
  readonly onRedo?: () => void;
}) {
  if (dictation.failure === 'mic') {
    return (
      <>
        <button
          className="icon-btn mic-btn is-off"
          type="button"
          aria-label={t('Нет доступа к микрофону')}
          aria-disabled="true"
          aria-describedby="mi-mic-off-tip"
        >
          <Icon name="micoff" />
        </button>
        <span className="mic-off-tip" id="mi-mic-off-tip" role="tooltip">
          {t('Нет доступа к микрофону')}
        </span>
      </>
    );
  }
  const recording = dictation.recording || dictation.settling;
  return (
    <button
      className={recording ? 'icon-btn mic-btn is-rec' : 'icon-btn mic-btn'}
      type="button"
      aria-label={recording ? t('Остановить запись') : t('Надиктовать')}
      onClick={() => {
        if (recording) {
          dictation.stop();
          return;
        }
        onRedo?.();
        dictation.start(text);
      }}
    >
      <Icon name="mic" />
    </button>
  );
}

/** Отказ диктовки: на 390 — строка галереи g24, шире — как раньше (без микрофона только значок). */
function VoiceFailureLine(props: {
  readonly failure: NonNullable<VoiceInput['failure']>;
  readonly onRetry: () => void;
}) {
  const narrow = useMockupLayout();
  const mic = props.failure === 'mic';
  if (narrow) {
    return (
      <StatusLine
        state="err"
        text={NARROW_FAILURE_TEXT[props.failure]}
        action={
          mic ? undefined : (
            <Button onClick={props.onRetry}>
              <Icon name="repeat" />
              {t('Повторить')}
            </Button>
          )
        }
      />
    );
  }
  if (mic) return null;
  return (
    <p className="li-copied c6-res mi-rec-err is-on" role="alert">
      <Icon name="warn" />
      {VOICE_FAILURE_TEXT[props.failure]}
      <button className="row-act" type="button" onClick={props.onRetry}>
        <Icon name="refresh" />
        {t('Повторить')}
      </button>
    </p>
  );
}

/** Поле ответа I2: текстом или голосом — сказанное дописывается к написанному. */
export function MockAnswerField(props: MockAnswerFieldProps) {
  const { dictation } = props;
  const voice = dictation.supported && (!props.readOnly || Boolean(props.onRedo));
  return (
    <div className="field mi-ans">
      <label htmlFor="mi-ans">{t('Ваш ответ')}</label>
      <div className="fld-mic mi-fld">
        <textarea
          id="mi-ans"
          value={props.text}
          readOnly={props.readOnly}
          placeholder={t('Напишите ответ своими словами')}
          aria-invalid={props.empty ? true : undefined}
          aria-describedby={props.empty ? 'mi-ans-err' : undefined}
          onChange={(event) => props.onChange(event.currentTarget.value)}
        />
        {voice ? (
          <MicButton
            text={props.text}
            dictation={dictation}
            onRedo={props.readOnly ? props.onRedo : undefined}
          />
        ) : null}
      </div>
      {voice && dictation.failure ? (
        <VoiceFailureLine failure={dictation.failure} onRetry={() => dictation.start(props.text)} />
      ) : null}
      {props.empty ? (
        <small className="is-err" id="mi-ans-err">
          <Icon name="warn" />
          {t('Напишите ответ')}
        </small>
      ) : null}
    </div>
  );
}
