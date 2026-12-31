import { logConnectorDiagnostic } from '../../../connections/connectorSession';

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
