import { t } from '../../../../shared/i18n/t';
import { useRef, type ChangeEvent } from 'react';
import { importOrder } from '../../i18n/importOrder';
import { RESUME_FILE_ACCEPT } from '../../workspace/readResumeFile';
import { Icon, Link, type IconName } from '../kit';
import { buildNodePath } from '../routes';
import { CONSULTANT_PATH } from '../shell/navigation';
import { useHhOffered } from './hhOffer';
import { ReplaceDialog, UploadStatus, useUpload } from './SourcesScreen';

interface Way {
  readonly icon: IconName;
  readonly title: string;
  readonly to: () => string;
  readonly hh?: true;
}

const OTHER_WAYS: readonly Way[] = [
  ...importOrder<Way>(
    {
      icon: 'brief2',
      title: t('Импортировать из hh.ru'),
      to: () => buildNodePath('a11'),
      hh: true,
    },
    { icon: 'linkedin', title: t('Импортировать из LinkedIn'), to: () => buildNodePath('a03') },
  ),
  { icon: 'mic', title: t('Расскажу сам'), to: () => CONSULTANT_PATH },
];

function OtherWays() {
  const hh = useHhOffered();
  return (
    <div className="alts mt4">
      {OTHER_WAYS.filter((way) => hh || !way.hh).map((way) => (
        <Link key={way.title} className="alt" to={way.to()}>
          <Icon name={way.icon} />
          <span>{way.title}</span>
        </Link>
      ))}
    </div>
  );
}

/** Тот же файл можно выбрать ещё раз: поле очищается сразу. */
function chooseFirst(
  event: ChangeEvent<HTMLInputElement>,
  choose: (file: File) => unknown,
): unknown {
  const file = event.target.files?.[0];
  event.target.value = '';
  return file ? choose(file) : undefined;
}

/** «Опыта нет» (макет e01): файл, площадки или разговор. */
export function DesktopEmpty() {
  const input = useRef<HTMLInputElement>(null);
  const { state, choose, run, cancel } = useUpload();
  const busy = state.step === 'checking' || state.step === 'reading';

  return (
    <section className="card" aria-labelledby="mx-empty">
      <h2 id="mx-empty" className="q-title">
        {t('Добавьте опыт, чтобы увидеть, кем вы можете работать')}
      </h2>
      <p className="money-sub">{t('По опыту покажем подходящие роли, зарплаты и вакансии.')}</p>
      <div className="drop mt4">
        <button
          type="button"
          className="btn is-primary is-lg"
          disabled={busy}
          onClick={() => input.current?.click()}
        >
          <Icon name="file" />
          {t('Загрузить резюме')}
        </button>
        <p>{t('PDF или DOCX, до 10 МБ')}</p>
      </div>
      <UploadStatus state={state} />
      {state.step === 'done' ? (
        <Link className="btn is-quiet" to={buildNodePath('p06')}>
          {t('Проверить записи')}
        </Link>
      ) : null}
      <OtherWays />
      <input
        ref={input}
        className="vh"
        type="file"
        accept={RESUME_FILE_ACCEPT}
        aria-hidden="true"
        tabIndex={-1}
        onChange={(event) => void chooseFirst(event, choose)}
      />
      <ReplaceDialog
        state={state}
        onCancel={cancel}
        onReplace={() => state.step === 'confirm' && run(state.file)}
      />
    </section>
  );
}
