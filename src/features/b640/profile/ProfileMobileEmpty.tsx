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
  return OTHER_WAYS.filter((way) => hh || !way.hh).map((way) => (
    <Link key={way.title} className="pf-m-way" to={way.to()}>
      <Icon name={way.icon} />
      {way.title}
    </Link>
  ));
}

/**
 * «Опыта нет» (макет G8, e01): файл, площадки или разговор; «Загрузить резюме» над меню.
 * `read` — резюме уже разобрано: главной кнопкой загрузка не возвращается (B877).
 */
export function ProfileMobileEmpty({ read = false }: { readonly read?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const { state, choose, run, cancel } = useUpload();
  const busy = state.step === 'checking' || state.step === 'reading';
  const pick = () => input.current?.click();

  function onFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void choose(file);
  }

  return (
    <section className="pf-m-card pf-m-empty" aria-labelledby="pf-empty">
      <h2 id="pf-empty">{t('Добавьте опыт')}</h2>
      <button type="button" className="pf-m-drop" disabled={busy} onClick={pick}>
        {t('PDF или DOCX, до 10 МБ')}
      </button>
      <UploadStatus state={state} />
      {state.step === 'done' ? (
        <Link className="pf-m-link" to={buildNodePath('p06')}>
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
        onChange={onFile}
      />
      {read ? null : (
        <button type="button" className="btn is-primary pf-m-pin" disabled={busy} onClick={pick}>
          <Icon name="file" />
          {t('Загрузить резюме')}
        </button>
      )}
      <ReplaceDialog
        state={state}
        onCancel={cancel}
        onReplace={() => state.step === 'confirm' && run(state.file)}
      />
    </section>
  );
}
