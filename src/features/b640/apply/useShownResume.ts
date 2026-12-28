import { useCallback, useEffect, useMemo, useState, type MutableRefObject } from 'react';
import { isTauriEnvironment } from '../../../services/desktop/desktopBridge';
import { CoachApiError } from '../../coach/apiClient';
import {
  APPROVED_RESUME_MISSING,
  attachLetterResume,
  prepareVacancyLetterResume,
  readGeneralResume,
  readStoredLetter,
  type ApprovedVacancyLetterResult,
  type ShownResumeChoice,
  type StoredLetterApproval,
} from '../../vacancies/vacancyLetterApi';
import { PROFILE_CHANGED } from '../profile/profileChanged';
import { useAsync } from '../responses/data/useAsync';
import { readAtsAttempt } from './ats/atsDesktop';

type Approved = ApprovedVacancyLetterResult;
type Resume = Approved['resume'];

interface CheckedResume {
  /** Чем приложенное резюме отличается от другого: версия или текст общего; не прочиталось — `null`. */
  readonly attachedId: string | null;
  /** Резюме на шаге «Резюме»; `null` — собирается заново из профиля. */
  readonly shown: Resume;
  readonly shownId: string | null;
  /** Без нового одобрения отклик не уходит. */
  readonly changed: boolean;
  /** Кандидат после одобрения изменил в профиле строки этого резюме (B965). */
  readonly outdated?: boolean;
  /** Одобренного резюме нет, а собрать его не удалось: без него отклик не уходит. */
  readonly failed?: true;
}

const idOf = (choice: ShownResumeChoice | null): string | null =>
  choice === null ? null : 'versionId' in choice ? choice.versionId : choice.digest;

const same = (resume: Resume, id: string | null): CheckedResume => ({
  attachedId: id,
  shown: resume,
  shownId: id,
  changed: false,
});

const REAPPROVE: CheckedResume = { attachedId: null, shown: null, shownId: null, changed: true };
const NOT_BUILT: CheckedResume = { ...REAPPROVE, changed: false, failed: true };

/** Что известно до сверки. */
interface Known {
  /** Профиль правили на этом экране. */
  readonly edited: boolean;
  /** С одобрением прочитано, что резюме разошлось с профилем. */
  readonly outdated: boolean;
  /** Состав резюме меняли на этом экране. */
  readonly composed: boolean;
}

/** Нажатие на сайте уже было: резюме отклика больше не меняется. */
async function wasPressed(vacancyId: string): Promise<boolean> {
  const attempt = isTauriEnvironment() ? await readAtsAttempt(vacancyId) : null;
  return Boolean(attempt && attempt.result !== 'failed');
}

/**
 * Нового резюме нет. Уйдёт ровно то, которое одобрено, — если его строки в профиле на месте.
 * Не узнать и этого: после правки профиля на этом экране отправка ждёт, иначе сбой её не держит.
 */
async function checkUnbuilt(
  vacancyId: string,
  resume: Resume,
  { edited, composed }: Known,
): Promise<CheckedResume> {
  const kept = same(resume, resume?.versionId ?? null);
  try {
    const { approval } = await readStoredLetter(vacancyId);
    const isChanged = approval?.resumeOutdated || approval?.resumeRecomposed;
    return isChanged && !(await wasPressed(vacancyId)) ? NOT_BUILT : kept;
  } catch {
    return edited || composed ? NOT_BUILT : kept;
  }
}

/** Новое резюме собирается и без правок профиля: причину называем, только когда она известна. */
async function profileChanged(vacancyId: string, { edited, outdated }: Known): Promise<boolean> {
  if (edited) return true;
  if (outdated) return true;
  // «Не разошлось» прочитано до сборки: профиль могли поправить в другой вкладке, спрашиваем снова.
  const stored = await readStoredLetter(vacancyId).catch(() => null);
  return stored?.approval?.resumeOutdated === true;
}

async function checkVersion(
  vacancyId: string,
  resume: Resume,
  known: Known,
): Promise<CheckedResume> {
  const attachedId = resume?.versionId ?? null;
  if (!resume || !attachedId || (await wasPressed(vacancyId))) return same(resume, attachedId);
  const { replaceable, versionId } = await prepareVacancyLetterResume(vacancyId);
  if (versionId === attachedId) return same(resume, attachedId);
  if (!replaceable || !versionId) return checkUnbuilt(vacancyId, resume, known);
  const outdated = await profileChanged(vacancyId, known);
  return {
    attachedId,
    shown: { ...resume, versionId },
    shownId: versionId,
    changed: true,
    outdated,
  };
}

/** Одобренного снимка нет: он не заменяется текущим резюме, кандидат одобряет его заново. */
async function checkMissing(vacancyId: string, resume: Resume): Promise<CheckedResume> {
  try {
    if (await wasPressed(vacancyId)) return same(resume, null);
    const { ready, replaceable } = await prepareVacancyLetterResume(vacancyId);
    return ready && replaceable ? REAPPROVE : same(resume, null);
  } catch {
    return NOT_BUILT;
  }
}

async function checkGeneral(
  vacancyId: string,
  resume: Resume,
  known: Known,
): Promise<CheckedResume> {
  try {
    const { digest, changed } = await readGeneralResume(vacancyId, 'approved');
    if (!changed || (await wasPressed(vacancyId))) return same(resume, digest);
    return { ...REAPPROVE, attachedId: digest, outdated: await profileChanged(vacancyId, known) };
  } catch (reason) {
    if (reason instanceof CoachApiError && reason.code === APPROVED_RESUME_MISSING)
      return checkMissing(vacancyId, resume);
    throw reason;
  }
}

async function check(vacancyId: string, resume: Resume, known: Known): Promise<CheckedResume> {
  if (!resume) return checkMissing(vacancyId, null);
  try {
    return await (resume.kind === 'master' ? checkGeneral : checkVersion)(vacancyId, resume, known);
  } catch {
    return checkUnbuilt(vacancyId, resume, known);
  }
}

/** Пусто — проверять нечего: письмо не одобрено или приложен файл самого кандидата. */
function checkKey(vacancyId: string, approved: Approved | null, attached: Resume): string {
  if (!approved || attached?.kind === 'general') return '';
  return [vacancyId, approved.documentId, attached?.documentId, attached?.versionId].join(':');
}

/** Профиль изменился при открытом экране: приложенное резюме сверяется заново. */
function useRecheck() {
  const [round, setRound] = useState(0);
  const [edited, setEdited] = useState(false);
  const [composed, setComposed] = useState(false);
  const recheck = useCallback(() => setRound((value) => value + 1), []);
  const recompose = useCallback(() => {
    setComposed(true);
    recheck();
  }, [recheck]);
  useEffect(() => {
    const onChanged = () => {
      setEdited(true);
      recheck();
    };
    window.addEventListener(PROFILE_CHANGED, onChanged);
    return () => window.removeEventListener(PROFILE_CHANGED, onChanged);
  }, [recheck]);
  return { round, edited, composed, recheck, recompose };
}

export interface ShownResume {
  /** Резюме, которое приложено и уйдёт. */
  readonly attached: Resume;
  /** Резюме на шаге «Резюме»: приложенное или собранное заново и ещё не одобренное. */
  readonly shown: Resume;
  readonly gate: 'open' | 'checking' | 'changed' | 'failed';
  /** Кандидат изменил профиль после одобрения: на шаге стоит новое резюме (B965). */
  readonly outdated: boolean;
  /** Собрать резюме ещё раз после сбоя. */
  readonly retry: () => void;
  /** Состав одобренного резюме изменён: сверить с тем, что собирается теперь. */
  readonly recompose: () => void;
  /** Одобрить показанное резюме. */
  readonly approve: (choice: ShownResumeChoice | null) => Promise<void>;
  /** Лист показан кандидату до одобрения письма. */
  readonly see: (choice: ShownResumeChoice | null) => void;
}

/** Одобрение письма, как его прочитал экран. */
export interface ReadApproval {
  /** Одобрение ещё читается: резюме не собираем, иначе его пришлось бы собирать дважды. */
  readonly pending: boolean;
  readonly stored: StoredLetterApproval | null;
}

/** О приложенном резюме уже сказано вместе с одобрением; после замены или новой сверки ответ старый. */
function readOutdated(
  stored: StoredLetterApproval | null,
  attached: Resume,
  round: number,
): boolean {
  const isSame = round === 0 && stored?.resume?.documentId === attached?.documentId;
  return isSame && stored?.resumeOutdated === true;
}

/** Кандидат одобряет то резюме, которое видит; уходит только оно (B785, B922). */
export function useShownResume(
  vacancyId: string,
  approved: Approved | null,
  /** Сюда ложится версия, которую кандидат видит: с письмом одобряется она (B952). */
  seenVersion?: MutableRefObject<string | null>,
  read: ReadApproval = { pending: false, stored: null },
): ShownResume {
  const [replaced, setReplaced] = useState<{ readonly of: string; readonly resume: Resume } | null>(
    null,
  );
  const [seen, setSeen] = useState<string | null>(null);
  const attached =
    approved && replaced?.of === approved.documentId ? replaced.resume : (approved?.resume ?? null);
  const { round, edited, composed, recheck, recompose } = useRecheck();
  const base = checkKey(vacancyId, approved, attached);
  const key = base && `${base}:${round}`;
  const load = useCallback(
    async () => ({ key, checked: key ? await check(vacancyId, attached, { edited, composed, outdated: readOutdated(read.stored, attached, round) }) : null }),
    // `key` меняется вместе с приложенным резюме.
    [vacancyId, key],
  );
  const { state } = useAsync(load, '');
  const checking = read.pending || (key !== '' && state.data?.key !== key);
  const checked = checking ? null : (state.data?.checked ?? null);
  const shown = useMemo(() => (checked ? checked.shown : attached), [checked, attached]);
  const isUnseen = seen !== null && Boolean(checked?.shownId) && seen !== checked?.shownId;
  const changed = Boolean(checked?.changed) || isUnseen;
  const approve = async (choice: ShownResumeChoice | null) => {
    const id = idOf(choice);
    if (approved && checked && choice && id !== checked.attachedId) {
      const resume = await attachLetterResume(vacancyId, choice);
      setReplaced({ of: approved.documentId, resume });
    } else if (checked?.changed) {
      // Профиль вернулся к одобренному тексту: прикладывать нечего.
      recheck();
    }
    setSeen(id);
  };
  const settled = checked?.failed ? 'failed' : changed ? 'changed' : 'open';
  const isApproved = approved !== null;
  // Одобренное с письмом резюме показывается само: видел ли его кандидат, говорит показ до одобрения.
  const see = useCallback(
    (choice: ShownResumeChoice | null) => {
      if (isApproved) return;
      setSeen(idOf(choice));
      if (seenVersion)
        seenVersion.current = choice && 'versionId' in choice ? choice.versionId : null;
    },
    [isApproved, seenVersion],
  );
  return { attached, shown, see, gate: checking ? 'checking' : settled, outdated: checked?.outdated === true, retry: recheck, recompose, approve };
}
