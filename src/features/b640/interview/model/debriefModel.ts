import { dayMonth } from '../../../../../shared/i18n/dates';
import { t } from '../../../../../shared/i18n/t';
import type { DebriefLine, DebriefMetrics } from '../../../../../server/domain/interviewDebrief';
import type { InterviewDebriefView } from '../../../../../server/domain/interviewDebriefView';

/** «04:12», после часа — «1:02:05». */
export function clock(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const pad = (value: number) => String(value).padStart(2, '0');
  const hours = Math.floor(total / 3600);
  const rest = `${pad(Math.floor((total % 3600) / 60))}:${pad(total % 60)}`;
  return hours > 0 ? `${hours}:${rest}` : rest;
}

const SHORT_RECORDING_MS = 10 * 60_000;

/** «3 с», «1 мин 20 с», «2 мин»; от 10 минут — «58 минут». */
export function durationText(ms: number): string {
  const seconds = Math.max(1, Math.round(ms / 1_000));
  if (seconds < 60) return t('{seconds}\u00a0с', { seconds });
  if (ms < SHORT_RECORDING_MS) {
    const rest = seconds % 60;
    const minutes = Math.floor(seconds / 60);
    return rest
      ? t('{minutes}\u00a0мин {rest}\u00a0с', { minutes, rest })
      : t('{minutes}\u00a0мин', { minutes });
  }
  return t(
    '{minutes, plural, one {# минута} few {# минуты} many {# минут} other {# минуты}}',
    { minutes: Math.round(ms / 60_000) },
  );
}

/** Строка под заголовком I4: «Арка Холдинг · интервью 12 ноября · с техническим директором». */
export function debriefLeadSub(input: {
  readonly company: string | undefined;
  readonly scheduledAt: string | null;
  readonly format: string | null;
  readonly interviewerName: string | null;
  readonly timeZone?: string;
}): string {
  const day =
    input.scheduledAt && !Number.isNaN(Date.parse(input.scheduledAt))
      ? dayMonth(new Date(input.scheduledAt), 'long', input.timeZone)
      : null;
  // Макет кончает строку собеседником; имя не склоняем, поэтому «собеседник: имя», без имени — формат.
  const name = input.interviewerName?.trim();
  const who = name ? t('собеседник: {name}', { name }) : input.format?.trim() || null;
  return [input.company?.trim() || null, day ? t('интервью {day}', { day }) : null, who]
    .filter((part): part is string => Boolean(part))
    .join(' · ');
}

export interface ShareParts {
  readonly candidate: number | null;
  readonly interviewer: number | null;
  readonly tempo: number;
  readonly pauses: number;
}

export function shareParts(metrics: DebriefMetrics): ShareParts {
  return {
    candidate: metrics.candidateShare,
    interviewer: metrics.interviewerShare,
    tempo: metrics.wordsPerMinute,
    pauses: metrics.longPauses,
  };
}

/** ⓘ «Откуда меры»: от какой записи, сколько минут, разделены ли голоса. */
export function measuresTip(startedAt: string, metrics: DebriefMetrics, voiced: boolean): string {
  const values = { day: dayMonth(new Date(startedAt)), duration: durationText(metrics.durationMs) };
  return voiced
    ? t('Считаем по расшифровке записи от {day}: {duration}, два голоса. Только слова, паузы и темп', values)
    : t('Считаем по расшифровке записи от {day}: {duration}, голоса не разделены. Только слова, паузы и темп', values);
}

/** Кто говорит в строке расшифровки; у загруженного файла голосов нет — `null`. */
export function speakerLabel(
  speaker: DebriefLine['speaker'],
  interviewerName: string | null,
): string | null {
  if (speaker === 'candidate') return t('Вы');
  if (speaker === 'interviewer') return interviewerName?.trim() || t('Интервьюер');
  return null;
}

const MEGABYTE = 1_048_576;
/** Меньше мегабайта — в килобайтах: «83 КБ», а не «0 МБ». */
export const fileSize = (bytes: number) =>
  bytes < MEGABYTE - 512
    ? t('{max} КБ', { max: Math.max(1, Math.round(bytes / 1024)) })
    : t('{round} МБ', { round: Math.round(bytes / MEGABYTE) });

/** Загруженный файл ещё расшифровывается или делится на голоса; разделён или сбой — уже нет. */
export function transcriptPending(
  debrief: Pick<InterviewDebriefView, 'recording' | 'voices'> | null,
): boolean {
  const status = debrief?.recording?.status;
  if (status === 'failed') return false;
  const voices = debrief?.voices?.status ?? 'none';
  return status !== 'ready' || voices === 'none';
}
