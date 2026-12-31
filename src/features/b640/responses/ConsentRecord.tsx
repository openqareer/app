import { t } from '../../../../shared/i18n/t';
import type { ApplyConsentEntry } from '../../../../shared/applyConsent';
import { ConsentItems, ConsentTextLink } from '../account/consentParts';
import { consentTitle } from './model/consentTitle';
import { dateTime } from './model/responseRow';

/**
 * B787: сохранённый текст согласия и поручение, по которому оно дано. Отпечаток политики, версия
 * поручения и команда остаются в записи и выгрузке: на экране служебных данных нет.
 */
export function ConsentRecord({ entry }: { readonly entry: ApplyConsentEntry }) {
  const { checkboxLabel, checkboxText } = entry;
  const label = checkboxLabel && checkboxLabel.trim() !== checkboxText.trim() ? checkboxLabel : null;
  const when = dateTime(entry.occurredAt);
  const facts = [
    entry.employer,
    entry.host,
    ...(when ? [when] : []),
    ...(label ? [t('Подпись у галочки: {label}', { label })] : []),
  ];
  return (
    <ConsentTextLink title={consentTitle(checkboxText)}>
      <p className="c5-lead">{entry.checkboxText}</p>
      <ul className="c5-list">
        {facts.map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
        {entry.policyUrl ? (
          <li>
            <a href={entry.policyUrl} target="_blank" rel="noopener noreferrer">
              {t('Политика работодателя')}
            </a>
          </li>
        ) : null}
      </ul>
      <ConsentItems capability="actions_on_behalf" versionId={entry.mandateVersion} />
    </ConsentTextLink>
  );
}
