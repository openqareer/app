import { t } from '../../../../shared/i18n/t';
import { getAccountCapabilityConsents } from '../../account/accountCapabilityConsentApi';
import { AUTO_APPLY_MANDATES } from '../../legal/capabilityConsents';
import { Link, StatusLine } from '../kit';
import { buildNodePath } from '../routes';

/** Поручение дано, но старое: отправку без нажатия оно не разрешает (B965). */
export async function mandateOutdated(): Promise<boolean> {
  const accepted = (await getAccountCapabilityConsents()).filter(
    ({ capability, revokedAt }) => capability === 'actions_on_behalf' && revokedAt === null,
  );
  return accepted.length > 0 && !accepted.some(({ versionId }) => AUTO_APPLY_MANDATES.includes(versionId));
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
