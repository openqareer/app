import { t } from '../../../../shared/i18n/t';
import { getAccountCapabilityConsents } from '../../account/accountCapabilityConsentApi';
import { isAutoMandateOutdated, lacksTermsMandate } from '../../legal/capabilityConsents';
import { grantedVersions } from '../account/dataModel';
import { Link, StatusLine } from '../kit';
import { buildNodePath } from '../routes';

/** `outdated` — автоотклики стоят, пока кандидат не обновит согласие; `lacksTerms` — идут, но без условий форм. */
export async function mandateState(): Promise<{ readonly outdated: boolean; readonly lacksTerms: boolean }> {
  const { actions_on_behalf: version } = grantedVersions(await getAccountCapabilityConsents());
  return { outdated: isAutoMandateOutdated(version), lacksTerms: lacksTermsMandate(version) };
}

/** Ведёт к строке «Отклики» на странице данных: согласие обновляют там. */
export function RenewMandate({
  className,
  onLeave,
}: {
  readonly className?: string;
  /** Экран остаётся в памяти: окно поверх него закрывает сама ссылка. */
  readonly onLeave?: () => void;
}) {
  return (
    <StatusLine
      className={className}
      state="err"
      text={t('Обновите согласие, без него автоотклики не отправляются')}
      action={
        <Link
          className="btn is-sm"
          to={`${buildNodePath('n05')}?consent=actions_on_behalf`}
          onClick={onLeave}
        >
          {t('Обновить согласие')}
        </Link>
      }
    />
  );
}
