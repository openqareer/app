import type { InterviewDebriefView } from '../../../../../server/domain/interviewDebriefView';
import { t } from '../../../../../shared/i18n/t';
import { durationText } from '../../interview/model/debriefModel';

type RecordingFacts = Pick<InterviewDebriefView, 'recording' | 'metrics'>;

/**
 * Вторая фраза «Что дальше» после интервью (макет o01c): «Запись из приложения есть, 58 минут.»
 * Фразы нет, пока записи нет или её длина ещё не известна.
 */
export function recordingLine(debrief: RecordingFacts | null): string | null {
  const recording = debrief?.recording;
  const durationMs = debrief?.metrics?.durationMs;
  if (!recording || recording.status !== 'ready' || !durationMs) return null;
  const duration = durationText(durationMs);
  return recording.source === 'app'
    ? t('Запись из приложения есть, {duration}.', { duration })
    : t('Запись из файла есть, {duration}.', { duration });
}
