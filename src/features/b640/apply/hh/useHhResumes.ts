import { t } from '../../../../../shared/i18n/t';
import { useCallback, useEffect, useRef, useState } from 'react';
import { hhPlacesUnchecked, hhSectionsRead, type HhResumeContent, type HhResumeSnapshot } from '../../../../../shared/hhCandidateSession';
import { isTauriEnvironment } from '../../../../services/desktop/desktopBridge';
import { apiErrorMessage } from '../../../coach/apiClient';
import { publishedResumes, type HhResumeItem } from '../../../connections/hhSessionPoll';
import { isHhVpnCheck } from '../../../../../shared/hhVpnCheck';
import { hhVpnText, useHhVpnBlocked } from '../../../connections/hhVpn';
import { useAsync } from '../../responses/data/useAsync';
import { HH_CAPTCHA, openHhSignIn, readHhResumeContent, readHhResumes, summaryOf } from './hhDesktop';
import { saveWithVisibility } from './hhCheckedRead';
import { forReview, readResumesForReview, type ReadPace } from './hhResumeReading';
import {
  chooseHhResumeFor,
  getHhResumeReview,
  getHhResumes,
  saveHhResumes,
  type HhResumeVacancyReview,
} from './hhSessionApi';

export type HhPicker =
  | { readonly kind: 'closed' }
  | { readonly kind: 'reading' }
  | { readonly kind: 'signin' }
  | { readonly kind: 'empty' }
  | {
      readonly kind: 'choose';
      readonly resumes: readonly HhResumeItem[];
      /** Весь прочитанный список, если в листе показана лишь часть: им сохраняется выбор. */
      readonly listed?: readonly HhResumeItem[] | undefined;
      /** B678: сверка с вакансией; `null` — не получилась, выбор всё равно возможен. */
      readonly review: HhResumeVacancyReview | null;
    }
  | { readonly kind: 'error'; readonly text: string; readonly captcha?: boolean };

export interface HhResumesState {
  /** Что прочитано в прошлый раз: выбранное резюме и весь список. */
  readonly snapshot: HhResumeSnapshot | null;
  readonly loading: boolean;
  /** B787: список резюме не загрузился — кандидат видит это, а не пустую колонку. */
  readonly failed: boolean;
  /** B982: копия выбранного резюме старая — правки по ней не предлагаются. */
  readonly outdated: HhOutdated;
  readonly picker: HhPicker;
  /** Открыть выбор: список и содержимое резюме читаются в сессии кандидата заново. */
  readonly openPicker: () => void;
  readonly closePicker: () => void;
  readonly signIn: () => void;
  readonly saving: boolean;
  readonly choose: (item: HhResumeItem, onChosen?: () => void) => void;
  /** Выбрать из известных резюме, без листа. */
  readonly pick: (resumeId: string) => Promise<void>;
  /** Прочитать страницу выбранного резюме ещё раз. */
  readonly reread: () => void;
  /** Запросить сохранённый список у сервера ещё раз. */
  readonly reload: () => void;
  /** Снимок, сохранённый сервером. */
  readonly replace: (saved: HhResumeSnapshot) => void;
}

export interface HhResumesOptions {
  /** Темп чтения страниц резюме в окне hh.ru; тесты читают без пауз. */
  readonly pace?: ReadPace;
}

type ReviewOutcome = { readonly saved: HhResumeSnapshot | null; readonly review: HhResumeVacancyReview | null };

/** Читает резюме списка, сохраняет их для сверки и берёт сверку с вакансией; сбой сверки выбор не закрывает. */
async function reviewList(
  items: readonly HhResumeItem[],
  previous: HhResumeSnapshot | null,
  vacancyId: string,
  pace: ReadPace | undefined,
): Promise<ReviewOutcome & { readonly read: ReadonlyMap<string, HhResumeContent> }> {
  const contents = await readResumesForReview(items, pace);
  const read = new Map(contents.map((content) => [content.id, content]));
  const listed = new Set(items.map((item) => item.id));
  const kept = previous?.selected?.text && listed.has(previous.selected.id) ? previous.selected : null;
  const selected = kept ? (read.get(kept.id) ?? kept) : null;
  try {
    const saved = await saveHhResumes(items.map(summaryOf), selected, contents.map(forReview), vacancyId);
    return { saved, review: await getHhResumeReview(vacancyId, true), read };
  } catch {
    return { saved: null, review: null, read };
  }
}

/** B787: снимок старше получаса или копия не доведена — при открытии шага резюме читается с hh.ru заново. */
export const HH_SNAPSHOT_STALE_MS = 30 * 60_000;

/** B982: у копии резюме дата своя; без неё или старше получаса — старая, чем бы ни свежил список. */
function isCopyOld(snapshot: HhResumeSnapshot, now: number): boolean {
  return !(now - Date.parse(snapshot.selectedCheckedAt ?? '') < HH_SNAPSHOT_STALE_MS);
}

/** `null` — правки по копии можно предлагать; иначе копия старая. */
export type HhOutdated = 'site' | 'reading' | 'failed' | null;

interface Attempt {
  readonly id: string;
  readonly ok: boolean;
}

function outdatedCopy(snapshot: HhResumeSnapshot | null, attempt: Attempt | null): HhOutdated {
  const selected = snapshot?.selected;
  if (!snapshot || !selected || !isCopyOld(snapshot, Date.now())) return null;
  // Перечитать может только приложение.
  if (!isTauriEnvironment()) return 'site';
  if (attempt?.id !== selected.id) return 'reading';
  return attempt.ok ? null : 'failed';
}

export function needsFreshRead(snapshot: HhResumeSnapshot | null, now: number): boolean {
  if (!snapshot) return false;
  const unfinished = snapshot.copy !== undefined && snapshot.copy.stage !== 'ready';
  return unfinished || isCopyOld(snapshot, now);
}

/** Разделы не прочитаны или снимок устарел: выбранное читаем сами, один раз за открытие шага. */
function useSectionsRefresh(vacancyId: string, snapshot: HhResumeSnapshot | null, replaceData: (saved: HhResumeSnapshot) => void) {
  const refreshed = useRef<{ readonly id: string; readonly done: Promise<void> } | null>(null);
  // Снимок после перечитывания: замыкание открытия листа помнит прежний.
  const latest = useRef(snapshot);
  useEffect(() => {
    latest.current = snapshot;
  }, [snapshot]);
  const [refreshing, setRefreshing] = useState(false);
  const [attempt, setAttempt] = useState<Attempt | null>(null);
  const reread = useCallback(() => {
    const selected = snapshot?.selected;
    if (!snapshot || !selected) return;
    setRefreshing(true);
    setAttempt(null);
    const run = async () => {
      const item = { id: selected.id, title: selected.title, url: `https://hh.ru/resume/${selected.id}` };
      const content = await readHhResumeContent(item);
      const stored = await saveHhResumes(snapshot.resumes, content, undefined, vacancyId);
      // Оказалось скрытым — сервер сам предложит другое; не ответил — остаётся сохранённое.
      const checked = await saveWithVisibility(content);
      const saved = (checked ? await getHhResumes(undefined, vacancyId).catch(() => null) : null) ?? stored;
      latest.current = saved;
      replaceData(saved);
      setAttempt({ id: selected.id, ok: true });
    };
    // Не прочиталось (вход, капча) — отклик уходит выбранным резюме как есть.
    refreshed.current = { id: selected.id, done: run().catch(() => setAttempt({ id: selected.id, ok: false })).finally(() => setRefreshing(false)) };
  }, [vacancyId, snapshot, replaceData]);
  useEffect(() => {
    const selected = snapshot?.selected;
    // Страницу hh.ru читает только приложение: в браузере ждать нечего.
    if (!isTauriEnvironment() || !selected || refreshed.current?.id === selected.id) return;
    // Прочитанное без проверки всех мест читаем заново один раз (B868).
    const whole = hhSectionsRead(selected.sections) && !hhPlacesUnchecked(selected.sections);
    if (whole && !needsFreshRead(snapshot, Date.now())) return;
    reread();
  }, [snapshot, reread]);
  // B868: человек выключил VPN и повторил — выбранное дочитывается этим же нажатием.
  const vpn = useHhVpnBlocked();
  const wasBlocked = useRef(vpn);
  useEffect(() => {
    if (wasBlocked.current && !vpn) reread();
    wasBlocked.current = vpn;
  }, [vpn, reread]);
  const settled = async () => {
    await refreshed.current?.done;
    return latest.current;
  };
  return { refreshing, settled, reread, outdated: outdatedCopy(snapshot, attempt) };
}

async function saveChoice(
  vacancyId: string,
  listed: readonly HhResumeItem[],
  item: HhResumeItem,
  known: HhResumeContent | undefined,
): Promise<HhResumeSnapshot> {
  await saveHhResumes(listed.map(summaryOf), known ?? (await readHhResumeContent(item)), undefined, vacancyId);
  return chooseHhResumeFor(vacancyId, item.id);
}

function listFailure(reason: unknown): HhPicker {
  return {
    kind: 'error',
    text: isHhVpnCheck(reason) ? hhVpnText() : t('Список резюме hh.ru не прочитался. Повторите.'),
    captcha: reason instanceof Error && reason.message === HH_CAPTCHA,
  };
}

function chooseFailure(reason: unknown): HhPicker {
  const text = isHhVpnCheck(reason)
    ? hhVpnText()
    : apiErrorMessage(reason, t('Резюме не прочиталось. Выберите его ещё раз.'));
  return { kind: 'error', text };
}

/** Список для листа: прочитан в окне hh.ru и сверен с вакансией. */
async function pickerList(previous: HhResumeSnapshot | null, vacancyId: string, pace: ReadPace | undefined) {
  const list = await readHhResumes();
  const resumes = list.kind === 'ready' ? publishedResumes(list.resumes) : [];
  if (resumes.length === 0) return { kind: list.kind === 'signed_out' ? ('signin' as const) : ('empty' as const) };
  const outcome = await reviewList(resumes, previous, vacancyId, pace);
  // B868: копию с двумя версиями одного места не предлагаем; сервер узнаёт о ней из этого чтения.
  const spoiled = new Set(outcome.saved?.spoiled ?? previous?.spoiled ?? []);
  const offered = resumes.filter((item) => !spoiled.has(item.id));
  const listed = offered.length < resumes.length ? resumes : undefined;
  return { kind: 'choose' as const, resumes: offered, listed, ...outcome };
}

const signInHh = () => void openHhSignIn();

/** Выбор из листа видят все открытые шаги отклика: «Резюме» и «Отправка» держат свои снимки. */
const CHOSEN = 'b640:hh-resume-chosen';
interface Chosen {
  readonly vacancyId: string;
  readonly saved: HhResumeSnapshot;
}

/** Ставит выбранный снимок (прежнего могло не быть) здесь и в остальных шагах. */
function useSharedChoice(
  vacancyId: string,
  replace: (saved: HhResumeSnapshot) => void,
): (saved: HhResumeSnapshot) => void {
  useEffect(() => {
    const take = (event: Event) => {
      const { detail } = event as CustomEvent<Chosen>;
      if (detail.vacancyId === vacancyId) replace(detail.saved);
    };
    window.addEventListener(CHOSEN, take);
    return () => window.removeEventListener(CHOSEN, take);
  }, [vacancyId, replace]);
  return (saved) => {
    replace(saved);
    window.dispatchEvent(new CustomEvent<Chosen>(CHOSEN, { detail: { vacancyId, saved } }));
  };
}

/** Название выбранного резюме из сохранённого в кабинете: hh.ru при этом не читается. */
export function useSavedHhResumeTitle(vacancyId: string): string | undefined {
  const load = useCallback((signal: AbortSignal) => getHhResumes(signal, vacancyId), [vacancyId]);
  const { state, replaceData } = useAsync(load, '');
  useSharedChoice(vacancyId, replaceData);
  return state.data?.selected?.title;
}

/** Резюме hh.ru кандидата: список и содержимое — из его сессии hh.ru; сверка с вакансией — на сервере. */
/** Чтение списка: идёт (в том числе повторное) или не удалось. */
function loadStatus(status: string, refreshing: boolean): { readonly loading: boolean; readonly failed: boolean } {
  return { loading: status === 'loading' || refreshing, failed: status === 'error' };
}

export function useHhResumes(vacancyId: string, options: HhResumesOptions = {}): HhResumesState {
  const load = useCallback((signal: AbortSignal) => getHhResumes(signal, vacancyId), [vacancyId]);
  const { state, reload, replaceData } = useAsync(load, '');
  const [picker, setPicker] = useState<HhPicker>({ kind: 'closed' });
  const [saving, setSaving] = useState(false);
  const read = useRef<ReadonlyMap<string, HhResumeContent>>(new Map());
  const snapshot = state.data ?? null;
  const share = useSharedChoice(vacancyId, replaceData);
  const { refreshing, settled, reread, outdated } = useSectionsRefresh(vacancyId, snapshot, replaceData);
  const pick = async (resumeId: string) => replaceData(await chooseHhResumeFor(vacancyId, resumeId));

  // Окно hh.ru одно: список читается после перечитывания выбранного.
  const openPicker = () => {
    setPicker({ kind: 'reading' });
    settled()
      .then(async (previous) => {
        const outcome = await pickerList(previous, vacancyId, options.pace);
        if (outcome.kind !== 'choose') return setPicker(outcome);
        read.current = outcome.read;
        if (outcome.saved) replaceData(outcome.saved);
        return setPicker({ kind: 'choose', resumes: outcome.resumes, listed: outcome.listed, review: outcome.review });
      })
      .catch((reason: unknown) => setPicker(listFailure(reason)));
  };

  const choose = (item: HhResumeItem, onChosen?: () => void) => {
    if (picker.kind !== 'choose') return;
    setSaving(true);
    // Прочитанное для сверки сервер хранит сам: выбор шлёт только выбранное резюме.
    saveChoice(vacancyId, picker.listed ?? picker.resumes, item, read.current.get(item.id))
      .then((saved) => {
        share(saved);
        setPicker({ kind: 'closed' });
        onChosen?.();
      })
      .catch((reason: unknown) => setPicker(chooseFailure(reason)))
      .finally(() => setSaving(false));
  };

  return {
    snapshot,
    ...loadStatus(state.status, refreshing),
    outdated,
    picker,
    openPicker,
    closePicker: () => setPicker({ kind: 'closed' }),
    signIn: signInHh,
    saving,
    choose,
    pick,
    reread, reload,
    replace: replaceData,
  };
}
