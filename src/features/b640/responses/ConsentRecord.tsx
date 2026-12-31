import { t } from '../../../../shared/i18n/t';
import type { ApplyConsentEntry } from '../../../../shared/applyConsent';
import { mandatedLabel } from '../apply/ats/atsMandatedLabel';
import { ConsentItems, ConsentTextLink } from '../account/consentParts';
import { dateTime } from './model/responseRow';

/** Журнал хранит все поставленные галочки (B1012): название говорит, что подтверждено. */
function titleOf(text: string): string {
  const kind = mandatedLabel(text);
  if (kind === 'terms') return t('Согласие с условиями сайта');
  return kind === 'truth' ? t('Подтверждение сведений') : t('Согласие на обработку данных');
}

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
    <ConsentTextLink title={titleOf(checkboxText)}>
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
