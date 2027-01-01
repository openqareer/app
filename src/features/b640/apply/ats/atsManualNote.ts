import { logConnectorDiagnostic } from '../../../connections/connectorSession';
import type { AtsField, AtsFormReport } from './atsFormTypes';

const FIELDS_NOTED = 40;

/** Имя поля так, как его принимает журнал приложения; значений здесь не бывает. */
const keyCode = (key: string): string =>
  key
    .slice(key.indexOf(':') + 1)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .slice(0, 60);

/** B1012: почему форма ушла в ручной режим — код и имя поля в журнале приложения. */
export function noteManual(code: string, key?: string): void {
  logConnectorDiagnostic('ats-form', `manual_${code}`, key ? keyCode(key) : undefined);
}

/**
 * Устройство страницы, на которой отклик остановился: имена, типы и обязательность полей.
 * Подписей, значений и адреса здесь нет.
 */
export function notePage(fields: readonly AtsField[], seen: AtsFormReport['form'] = {}): void {
  const flag = (value?: boolean) => (value ? 1 : 0);
  const code = (seen.state ?? 'kept').replace(/[^a-z0-9_-]/g, '-').slice(0, 24);
  logConnectorDiagnostic(
    'ats-form',
    'page_state',
    `${code}_fields${fields.length}_loaded${flag(seen.loaded)}_offer${flag(seen.offer)}`,
  );
  for (const { key, kind, required } of fields.slice(0, FIELDS_NOTED))
    logConnectorDiagnostic(
      'ats-form',
      'page_field',
      `${required ? 'r' : 'o'}_${kind}_${keyCode(key)}`.slice(0, 60),
    );
}

/** Что стоит вокруг поля без подписи: по этому видно, где площадка держит вопрос. */
export function noteBeyond(fields: readonly AtsField[], code: string, key?: string): void {
  for (const part of fields.find((field) => field.key === key)?.around ?? [])
    logConnectorDiagnostic(
      'ats-form',
      'page_around',
      part
        .toLowerCase()
        .replace(/[^a-z0-9_-]/g, '-')
        .slice(0, 60),
    );
  noteManual(code, key);
}
