import { t } from '../../../../shared/i18n/t';
import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import type {
  CandidateCompanyOpportunity,
  CandidateCompanyWantPage,
  CandidateCompanyWantStageFilter,
} from '../../../../shared/candidateCompany';
import { listApplicationsPool, type ApplicationView } from '../../applications/applicationsApi';
import { DEFAULT_COMPANY_WANT_QUERY, getCompanyWantPage } from '../../applications/companyWantsApi';
import { apiErrorMessage } from '../../coach/apiClient';
import { setCandidateCompanyWantByName } from '../../vacancies/candidateCompaniesApi';
import { companyLookupKey } from '../../vacancies/vacancyScreenCollections';
import { Button, Icon, InfoTip, Link, ResultLine, StatusLine } from '../kit';
import { buildNodePath } from '../routes';
import { CompanySeg } from '../companies/CompanySeg';
import { getB640CompanyPage } from '../companies/companiesApi';
import { companyNodePath } from '../vacancies/companyPath';
import { useWideList } from '../vacancies/list/useWideList';
import { useResponseMarks } from './data/responseSummaryApi';
import { useAsync, type AsyncState } from './data/useAsync';
import { longDate, type TagTone } from './model/responseRow';
import './wants-m.css';
import '../companies/wide/companies-wide.css';

const NAME_MAX = 120;

interface Chip {
  readonly id: CandidateCompanyWantStageFilter;
  readonly label: string;
  readonly count: (page: CandidateCompanyWantPage) => number;
}

const wantChips = (): readonly Chip[] => [
  { id: 'all', label: t('Все'), count: (page) => page.counts.all },
  { id: 'new', label: t('Новые вакансии'), count: (page) => page.counts.new },
  { id: 'waiting', label: t('Жду вакансию'), count: (page) => page.counts.waiting },
  { id: 'path', label: t('Ищу связи'), count: (page) => page.counts.path },
];

export interface CompanyWantFace {
  readonly tag: { readonly tone: TagTone; readonly label: string };
  readonly brief: string;
  readonly actionLabel: string;
  /** Куда ведёт следующий шаг: письмо черновика или карточка этой компании (v10b). */
  readonly actionPath: string;
}

function vacanciesBrief(company: CandidateCompanyOpportunity, pending: boolean): string | null {
  if (pending) return null;
  return company.vacancyCount > 0
    ? t('{count, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}}', {
        count: company.vacancyCount,
      })
    : t('нет вакансий');
}

function contactsBrief(company: CandidateCompanyOpportunity): string | null {
  if (company.contactsCount === null) return null;
  return company.contactsCount > 0
    ? t(
        '{count, plural, one {# знакомый} few {# знакомых} many {# знакомых} other {# знакомых}}',
        { count: company.contactsCount },
      )
    : t('знакомых нет');
}

function nextStepLabel(company: CandidateCompanyOpportunity): string | null {
  const text = company.nextStep?.text.trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : null;
}

/** Карточка компании; без названия компании ссылки на неё нет. */
function companyPath(company: CandidateCompanyOpportunity): string {
  return companyNodePath(company.name) ?? buildNodePath('a02');
}

/** Отклик-черновик компании: письмо ещё не одобрено, вакансия известна. */
export function companyDraftId(
  company: CandidateCompanyOpportunity,
  applications: readonly ApplicationView[],
  approved: ReadonlySet<string>,
): string | null {
  const vacancyIds = new Set(company.vacancies.map((vacancy) => vacancy.id));
  const name = companyLookupKey(company.name);
  const draft = applications.find((item) => {
    if (item.stage !== 'saved' || !item.clusterId) return false;
    if (item.materials.coverLetter || approved.has(item.id)) return false;
    if (vacancyIds.has(item.clusterId)) return true;
    const vacancy = item.vacancy;
    return Boolean(
      name && !vacancy?.companyHidden && companyLookupKey(vacancy?.company ?? '') === name,
    );
  });
  return draft?.id ?? null;
}

type FaceAction = Pick<CompanyWantFace, 'actionLabel' | 'actionPath'>;

function faceAction(
  company: CandidateCompanyOpportunity,
  pending: boolean,
  draftId: string | null,
): FaceAction {
  if (draftId) {
    return {
      actionLabel: t('Проверить письмо'),
      actionPath: buildNodePath('o02', { responseId: draftId }),
    };
  }
  const hasVacancies = company.hasNewVacancies || (!pending && company.vacancyCount > 0);
  const withoutVacancies =
    (company.contactsCount ?? 0) > 0
      ? t('Написать знакомому')
      : (nextStepLabel(company) ?? t('Найти связи'));
  return {
    actionLabel: hasVacancies ? t('Смотреть вакансии') : withoutVacancies,
    actionPath: companyPath(company),
  };
}

function faceTag(company: CandidateCompanyOpportunity): CompanyWantFace['tag'] {
  if (company.hasNewVacancies) return { tone: 'ok', label: t('новые вакансии') };
  if (company.wantStage === 'waiting') return { tone: 'part', label: t('жду вакансию') };
  if (company.wantStage === 'path') return { tone: 'miss', label: t('ищу связи') };
  return { tone: '', label: t('хочу') };
}

/**
 * Строка компании: статус, «вакансии · знакомые» и следующий шаг. Пока подборка догружается
 * (`pending`), число вакансий не показывается, чтобы не написать «нет вакансий» раньше времени.
 */
export function companyWantFace(
  company: CandidateCompanyOpportunity,
  pending = false,
  draftId: string | null = null,
): CompanyWantFace {
  const brief = [vacanciesBrief(company, pending), contactsBrief(company)]
    .filter(Boolean)
    .join(' · ');
  return { tag: faceTag(company), brief, ...faceAction(company, pending, draftId) };
}

const freshNote = (): string =>
  t('Вакансии на {date}. Новые появились за последние 7 дней', {
    date: longDate(new Date().toISOString()) ?? '',
  });

/** На 390 число компаний видно в чипе «Все», заголовок начинается с новых вакансий (g23). */
function headline(page: CandidateCompanyWantPage, short: boolean): string {
  const { all, new: fresh } = page.counts;
  if (short && fresh > 0) {
    return t(
      'Новые вакансии в {fresh, plural, one {# компании} few {# компаниях} many {# компаниях} other {# компании}}',
      { fresh },
    );
  }
  if (fresh > 0) {
    return t(
      '{all, plural, one {# компания} few {# компании} many {# компаний} other {# компании}}, в {fresh} есть новые вакансии',
      { all, fresh },
    );
  }
  return t(
    '{all, plural, one {# компания} few {# компании} many {# компаний} other {# компании}}',
    { all },
  );
}

/** g23: пояснение стоит сразу за последним словом заголовка и не переносится от него. */
function WantsTitle({ text }: { readonly text: string }) {
  const cut = text.lastIndexOf(' ') + 1;
  return (
    <h2 className="lead-title is-long">
      {text.slice(0, cut)}
      <span className="cw-nw">
        {`${text.slice(cut)} `}
        <InfoTip label={freshNote()} text={freshNote()} />
      </span>
    </h2>
  );
}

interface AddFormProps {
  readonly primary: boolean;
  readonly onAdded: (name: string) => void;
}

function useAddCompany(onAdded: (name: string) => void) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Пустое название повторять нечем; отказ сервера — кнопкой рядом (g23z). */
  const [canRetry, setCanRetry] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const value = name.trim();
    if (!value) {
      setError(t('Введите название компании.'));
      setCanRetry(false);
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const added = await setCandidateCompanyWantByName(value);
      setName('');
      onAdded(added.name);
    } catch (reason: unknown) {
      setError(apiErrorMessage(reason, t('Не получилось добавить. Повторите.')));
      setCanRetry(true);
    } finally {
      setBusy(false);
    }
  }

  return { name, setName, busy, error, canRetry, submit };
}

function AddCompanyForm({ primary, onAdded }: AddFormProps) {
  const { name, setName, busy, error, canRetry, submit } = useAddCompany(onAdded);

  return (
    <form className="cw-add" onSubmit={(event) => void submit(event)} noValidate>
      <div className="field">
        <label htmlFor="cw-add">{t('Добавить компанию')}</label>
        <input
          id="cw-add"
          type="text"
          placeholder={t('Например, Северсталь')}
          maxLength={NAME_MAX}
          value={name}
          aria-invalid={error ? true : undefined}
          onChange={(event) => setName(event.currentTarget.value)}
        />
        {error ? (
          <StatusLine
            state="err"
            text={error}
            action={canRetry ? <Button type="submit">{t('Повторить')}</Button> : undefined}
          />
        ) : null}
      </div>
      <Button type="submit" variant={primary ? 'primary' : 'default'} busy={busy}>
        {primary ? t('Добавить компанию') : t('Добавить')}
      </Button>
    </form>
  );
}

interface CompanyRowProps {
  readonly company: CandidateCompanyOpportunity;
  readonly pending: boolean;
  readonly draftId: string | null;
  /** Первая строка с черновиком письма: главное действие экрана. */
  readonly next: boolean;
}

function CompanyRow({ company, pending, draftId, next }: CompanyRowProps) {
  const face = companyWantFace(company, pending, draftId);
  const wide = useWideList();
  return (
    <li className={next ? 'cw-row is-next' : 'cw-row'}>
      <Link className="cw-co" to={companyPath(company)}>
        <b>{company.name}</b>
        {company.industry ? <span className="cw-ind">{company.industry}</span> : null}
      </Link>
      <span className="cw-st">
        <span className={`tag ${face.tag.tone}`}>{face.tag.label}</span>
      </span>
      <span className="cw-brief num">
        {company.industry ? <span className="cw-ind-m">{company.industry} · </span> : null}
        {pending ? <span className="cw-wait" aria-hidden="true" /> : null}
        {pending && face.brief ? ' · ' : null}
        {face.brief}
      </span>
      <span className="cw-act">
        <Link
          className={next ? (wide ? 'btn is-primary' : 'btn') : wide ? 'btn is-quiet' : 'btn cw-ib'}
          to={face.actionPath}
          aria-label={`${face.actionLabel}: ${company.name}`}
        >
          {face.actionLabel}
        </Link>
      </span>
      {wide ? (
        <Link className="cw-open" to={companyPath(company)} aria-label={t('Открыть: {name}', { name: company.name })}>
          <Icon name="right" />
        </Link>
      ) : null}
    </li>
  );
}

interface WantsState {
  readonly stage: CandidateCompanyWantStageFilter;
  readonly pickStage: (next: CandidateCompanyWantStageFilter) => void;
  readonly state: AsyncState<CandidateCompanyWantPage>;
  readonly reload: () => void;
  readonly extra: readonly CandidateCompanyOpportunity[];
  readonly moreState: 'idle' | 'busy' | 'error';
  readonly showMore: (offset: number) => void;
  readonly applications: readonly ApplicationView[];
  readonly approved: ReadonlySet<string>;
  readonly added: string | null;
  readonly onAdded: (name: string) => void;
}

/** Паузы перезапроса: нарастают, в сумме не больше минуты. */
const PENDING_DELAYS_MS = [2_000, 4_000, 8_000, 16_000, 30_000] as const;

/** Пауза перед перезапросом номер `attempt`; null — минута вышла, больше не спрашиваем. */
export function pendingRefreshDelay(attempt: number): number | null {
  return PENDING_DELAYS_MS[attempt] ?? null;
}

/** Подборка догружается: счётчики вакансий перезапрашиваются сами, без кнопки (B645). */
function usePendingRefresh(state: AsyncState<CandidateCompanyWantPage>, reload: () => void): void {
  const [tries, setTries] = useState(0);
  const pending = state.status === 'ready' && state.data.vacanciesPending === true;
  useEffect(() => {
    const delay = pending ? pendingRefreshDelay(tries) : null;
    if (delay === null) return undefined;
    const timer = setTimeout(() => {
      setTries((value) => value + 1);
      reload();
    }, delay);
    return () => clearTimeout(timer);
  }, [pending, tries, reload]);
}

const NO_APPLICATIONS: readonly ApplicationView[] = [];

async function loadApplications(signal: AbortSignal): Promise<readonly ApplicationView[]> {
  return (await listApplicationsPool({}, signal)).items;
}

/** Отклики для «Проверить письмо»; не загрузились — строки ведут в карточки компаний. */
function useDrafts(): Pick<WantsState, 'applications' | 'approved'> {
  const { state } = useAsync(loadApplications, t('Отклики не загрузились.'));
  const { approvedLetters } = useResponseMarks();
  return { applications: state.data ?? NO_APPLICATIONS, approved: approvedLetters };
}

/** Число на вкладке «Все компании» (g23); не загрузилось — вкладка без числа. */
function useAllCompaniesCount(): number | undefined {
  const [all, setAll] = useState<number>();
  useEffect(() => {
    let live = true;
    const controller = new AbortController();
    getB640CompanyPage({}, controller.signal)
      .then((page) => {
        if (live) setAll(page.filterCounts.all);
      })
      .catch(() => undefined);
    return () => {
      live = false;
      controller.abort();
    };
  }, []);
  return all;
}

function useCompanyWantsList(): WantsState {
  const [stage, setStage] = useState<CandidateCompanyWantStageFilter>('all');
  const [extra, setExtra] = useState<readonly CandidateCompanyOpportunity[]>([]);
  const [moreState, setMoreState] = useState<'idle' | 'busy' | 'error'>('idle');
  const [added, setAdded] = useState<string | null>(null);
  const load = useCallback(
    () => getCompanyWantPage({ ...DEFAULT_COMPANY_WANT_QUERY, stage }, 0),
    [stage],
  );
  const { state, reload } = useAsync(load, t('Компании не загрузились.'));
  usePendingRefresh(state, reload);
  const drafts = useDrafts();
  return {
    ...drafts,
    stage,
    state,
    reload,
    extra,
    moreState,
    added,
    pickStage: (next) => {
      setExtra([]);
      setAdded(null);
      setStage(next);
    },
    showMore: (offset) => {
      setMoreState('busy');
      getCompanyWantPage({ ...DEFAULT_COMPANY_WANT_QUERY, stage }, offset)
        .then((next) => {
          setExtra((current) => [...current, ...next.items]);
          setMoreState('idle');
        })
        .catch(() => setMoreState('error'));
    },
    onAdded: (name) => {
      setExtra([]);
      setAdded(name);
      reload();
    },
  };
}

/** Классы макета только от 1100 px: на телефоне этот экран пока прежний. */
function WantsPage({ children }: { readonly children: ReactNode }) {
  const wide = useWideList();
  return (
    <div
      className={wide ? 'page two cow cow-wants' : 'page two'}
      data-b640-node="o08"
      data-b640-section="companies"
    >
      {children}
    </div>
  );
}

function WantsPending({ wants }: { readonly wants: WantsState }) {
  return (
    <WantsPage>
      <CompanySeg current="o08" />
      {wants.state.status === 'error' ? (
        <StatusLine
          state="err"
          text={wants.state.error}
          action={<Button onClick={wants.reload}>{t('Повторить')}</Button>}
        />
      ) : (
        <p className="ls-state" role="status">
          {t('Загружаем компании…')}
        </p>
      )}
    </WantsPage>
  );
}

function WantsEmpty({ onAdded }: { readonly onAdded: (name: string) => void }) {
  return (
    <WantsPage>
      <CompanySeg current="o08" />
      <div className="col col-wide">
        <section className="lead is-empty" aria-labelledby="cw-title">
          <h2 className="lead-title is-long" id="cw-title">
            {t('Компаний пока нет')}
          </h2>
          <AddCompanyForm primary onAdded={onAdded} />
        </section>
      </div>
    </WantsPage>
  );
}

interface WantsListProps {
  readonly wants: WantsState;
  readonly page: CandidateCompanyWantPage;
}

function WantsList({ wants, page }: WantsListProps) {
  const items = [...page.items, ...wants.extra];
  const left = page.total - items.length;
  const draftIds = items.map((item) => companyDraftId(item, wants.applications, wants.approved));
  const nextIndex = draftIds.findIndex((id) => id !== null);
  return (
    <>
      {items.length === 0 ? (
        <p className="ls-state" role="status">
          {t('С таким статусом компаний нет')}
        </p>
      ) : (
        <ul className="cw-rows cw-list" aria-label={t('Компании')}>
          {items.map((company, index) => (
            <CompanyRow
              company={company}
              key={company.key}
              pending={page.vacanciesPending === true}
              draftId={draftIds[index] ?? null}
              next={index === nextIndex}
            />
          ))}
        </ul>
      )}
      {page.vacanciesPending ? (
        <p className="ls-state">{t('Число вакансий появится, когда подборка догрузится.')}</p>
      ) : null}
      {left > 0 ? (
        <div className="vl-foot">
          <span className="vl-shown num">{t('{shown} из {total}', { shown: items.length, total: page.total })}</span>
          <Button busy={wants.moreState === 'busy'} onClick={() => wants.showMore(items.length)}>
            {t('Показать ещё {count}', { count: Math.min(page.limit, left) })}
          </Button>
        </div>
      ) : null}
      {wants.moreState === 'error' ? (
        <StatusLine
          state="err"
          text={t('Не получилось загрузить ещё. Повторите.')}
          action={<Button onClick={() => wants.showMore(items.length)}>{t('Повторить')}</Button>}
        />
      ) : null}
    </>
  );
}

/** «Хочу в компанию» (O8) и пустое состояние (O8b). */
export function CompanyWantsScreen() {
  const wants = useCompanyWantsList();
  const all = useAllCompaniesCount();
  const wide = useWideList();
  const page = wants.state.data;
  if (!page) return <WantsPending wants={wants} />;
  if (page.counts.all === 0) return <WantsEmpty onAdded={wants.onAdded} />;
  return (
    <WantsPage>
      <CompanySeg current="o08" all={all} want={page.counts.all} />
      <div className="col col-wide">
        <section className="lead" aria-label={headline(page, !wide)}>
          <div className="lead-head">
            <WantsTitle text={headline(page, !wide)} />
          </div>
          <div className="chips" role="group" aria-label={t('Статус')}>
            {wantChips().map((chip) => (
              <button
                className="chip"
                type="button"
                key={chip.id}
                aria-pressed={wants.stage === chip.id}
                onClick={() => wants.pickStage(chip.id)}
              >
                {chip.id === 'new' && page.vacanciesPending ? (
                  <>
                    {`${chip.label} · `}
                    <span className="cw-wait is-num" aria-hidden="true" />
                  </>
                ) : (
                  `${chip.label} · ${chip.count(page)}`
                )}
              </button>
            ))}
          </div>
          <WantsList wants={wants} page={page} />
          <AddCompanyForm primary={false} onAdded={wants.onAdded} />
          {wants.added ? <ResultLine text={t('{name} добавлена в список', { name: wants.added })} /> : null}
        </section>
      </div>
    </WantsPage>
  );
}
