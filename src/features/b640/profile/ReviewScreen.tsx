import { t } from '../../../../shared/i18n/t';
import { useEffect, useState } from 'react';
import { apiErrorMessage } from '../../coach/apiClient';
import { getCandidate } from '../../coach/candidateSnapshotApi';
import { confirmProfileExperience } from '../../resume/profileHistoryApi';
import { getResumeStudio } from '../../resume/resumeApi';
import { ActionDock, Button, Icon, Link, StatusLine, useIsMobile } from '../kit';
import { buildNodePath, type B640Node } from '../routes';
import { useShell } from '../shell/ShellContext';
import { BlockError, BlockSkeleton } from '../today/parts';
import { useLoad } from '../today/useLoad';
import { reviewRows, type ReviewRow } from './experienceForm';
import { splitVisible } from './profileModel';
import { CityRow } from './CityRow';
import { PROFILE_CHANGED } from './profileChanged';
import { residenceCity } from './residenceModel';
import { hasRoleFork, restCompanies } from './roleFork';
import { useResumeImport } from './resumeImportStore';

const VISIBLE = 3;

export async function loadReview(): Promise<readonly ReviewRow[]> {
  const [view, candidate] = await Promise.all([getResumeStudio(), getCandidate()]);
  return view.draft ? reviewRows(view.draft, candidate.memory) : [];
}

type ConfirmState = 'idle' | 'busy' | 'done' | { readonly error: string };

function Facts({ row }: { readonly row: ReviewRow }) {
  return (
    <dl className="pw-kv">
      <dt>{t('Компания')}</dt>
      <dd>{row.employer || <span className="dim">{t('не указана')}</span>}</dd>
      <dt>{t('Даты')}</dt>
      <dd className="num">{row.period || <span className="dim">{t('не указаны')}</span>}</dd>
      <dt>{t('Команда')}</dt>
      <dd>{row.team ?? <span className="dim">{t('не указана')}</span>}</dd>
    </dl>
  );
}

function ReviewCard({ row, level }: { readonly row: ReviewRow; readonly level: 3 | 4 }) {
  const [state, setState] = useState<ConfirmState>(row.confirmed ? 'done' : 'idle');
  const name = row.employer || row.title;
  const Title = `h${level}` as const;

  async function confirm() {
    setState('busy');
    try {
      await confirmProfileExperience(row.id);
      setState('done');
    } catch (reason) {
      setState({ error: apiErrorMessage(reason, t('Не удалось подтвердить запись.')) });
    }
  }

  return (
    <article className="pg pw" aria-labelledby={`pw-${row.id}`}>
      <Title className="pg-t" id={`pw-${row.id}`}>
        {row.title}
      </Title>
      <Facts row={row} />
      <div className="pr-acts">
        {state === 'done' ? (
          <span className="pw-ok">
            <Icon name="check" />
            {t('Подтверждено')}
          </span>
        ) : (
          <Button
            icon="check"
            busy={state === 'busy'}
            aria-label={t('Верно: {name}', { name })}
            onClick={() => void confirm()}
          >
            {t('Верно')}
          </Button>
        )}
        <Link className="row-act" to={row.editPath} aria-label={t('Исправить: {name}', { name })}>
          <Icon name="edit" />
          {t('Исправить')}
        </Link>
      </div>
      {typeof state === 'object' ? <StatusLine state="err" text={state.error} /> : null}
    </article>
  );
}

interface ReviewListProps {
  readonly rows: readonly ReviewRow[];
  /** Уровень заголовков записей: в p04b они внутри блока с h3. */
  readonly level?: 3 | 4;
}

export function ReviewList({ rows, level = 3 }: ReviewListProps) {
  const { shown, rest } = splitVisible(rows, VISIBLE);
  const names = restCompanies(rest);
  if (rows.length === 0) return <p className="mod-text">{t('Мест работы пока нет')}</p>;
  return (
    <>
      {shown.map((row) => (
        <ReviewCard row={row} level={level} key={row.id} />
      ))}
      {rest.length > 0 ? (
        <details className="more-n">
          <summary>
            <Icon name="down" />
            {t('Ещё {count, plural, one {# место работы} few {# места работы} many {# мест работы} other {# места работы}}', { count: rest.length })}
            {names ? <span className="dim">{` · ${names}`}</span> : null}
          </summary>
          {rest.map((row) => (
            <ReviewCard row={row} level={level} key={row.id} />
          ))}
        </details>
      ) : null}
    </>
  );
}

/** p06 «Проверка записей»: как прочитан профиль, «Верно» или «Исправить» у каждого места. */
/** B811: город не распознан — на его месте вопрос; названный город остаётся на виду. */
function ResidenceAsk() {
  const load = useLoad(getResumeStudio);
  const [asked, setAsked] = useState(false);
  const draft = load.state === 'ready' ? load.data.draft : undefined;
  const { retry } = load;
  const empty = Boolean(draft) && !residenceCity(draft!);
  useEffect(() => {
    if (empty) setAsked(true);
  }, [empty]);
  useEffect(() => {
    window.addEventListener(PROFILE_CHANGED, retry);
    return () => window.removeEventListener(PROFILE_CHANGED, retry);
  }, [retry]);
  return draft && (empty || asked) ? <CityRow draft={draft} /> : null;
}

interface ConfirmNextProps {
  readonly rows: readonly ReviewRow[];
  readonly to: string;
  readonly label: string;
  readonly loading?: boolean;
}

/**
 * B811: кнопка под вопросом «всё верно?» и есть ответ — она подтверждает
 * показанные места и ведёт дальше. Одно правило для p06 и «Подключений».
 */
export function ConfirmNext({ rows, to, label, loading = false }: ConfirmNextProps) {
  const { navigate } = useShell();
  const [state, setState] = useState<ConfirmState>('idle');

  async function proceed() {
    setState('busy');
    try {
      for (const row of rows.filter((item) => !item.confirmed)) {
        await confirmProfileExperience(row.id);
      }
      navigate(to);
    } catch (reason) {
      setState({ error: apiErrorMessage(reason, t('Не удалось подтвердить записи.')) });
    }
  }

  return (
    <>
      {typeof state === 'object' ? <StatusLine state="err" text={state.error} /> : null}
      <Button
        icon="arrow"
        variant="primary"
        busy={state === 'busy'}
        disabled={loading}
        onClick={() => void proceed()}
      >
        {label}
      </Button>
    </>
  );
}

export function ReviewScreen({ node }: { readonly node: B640Node }) {
  const rows = useLoad(loadReview);
  const mobile = useIsMobile();
  const imported = useResumeImport().step === 'done';
  const { retry } = rows;
  useEffect(() => {
    if (imported) retry();
  }, [imported, retry]);
  // Несколько ролей в резюме — дальше развилка ролей (s10), иначе профиль.
  const ready = rows.state === 'ready' ? rows.data : [];
  const fork = hasRoleFork(ready);
  const next = (
    <ConfirmNext
      rows={ready}
      to={buildNodePath(fork ? 's10' : 's01')}
      label={fork ? t('Выбрать роль') : t('Дальше')}
      loading={rows.state === 'loading'}
    />
  );
  return (
    <div className="page pf" data-b640-node={node.code} data-b640-section={node.section}>
      <div className="col">
        <section className="lead" aria-labelledby="pf-t">
          <h2 className="lead-title is-long" id="pf-t">
            {t('Так мы прочитали ваш профиль — всё верно?')}
          </h2>
          <ResidenceAsk />
          {rows.state === 'loading' ? <BlockSkeleton label={t('Загружаем записи')} rows={3} /> : null}
          {rows.state === 'error' ? (
            <BlockError text={t('Не удалось загрузить записи.')} onRetry={rows.retry} />
          ) : null}
          {rows.state === 'ready' ? <ReviewList rows={rows.data} /> : null}
          {mobile ? <ActionDock kind="commit" primary={next} /> : null}
        </section>
      </div>
      {mobile ? null : <ActionDock kind="auto" primary={next} />}
    </div>
  );
}
