import { t } from '../../../../../shared/i18n/t';
import { dayMonth } from '../../../../../shared/i18n/dates';
import { useEffect, useState } from 'react';
import { fetchTariffQuotas, type TariffLadderState } from '../../../tariffs/tariffQuotaApi';
import { Link } from '../../kit';
import { buildNodePath } from '../../routes';

/** Строка под фильтрами, когда роли подбора упёрлись в тариф (макеты B832, R1, R4 и R6). */
export function roleLimitText(roles: TariffLadderState['roles']): {
  readonly text: string;
  readonly cta: string | null;
} | null {
  if (roles.max === null) return null;
  const upgrade = roles.max === 1 ? 'Standard' : 'Pro';
  const cta =
    roles.selected >= roles.max
      ? roles.max === 1
        ? t('Другие роли на {upgrade}', { upgrade })
        : t('Все роли на {upgrade}', { upgrade })
      : null;
  const from = roles.changeAvailableFrom ? new Date(roles.changeAvailableFrom) : null;
  if (!roles.canChange && from && !Number.isNaN(from.getTime())) {
    return { text: t('Сменить роль можно {day}', { day: dayMonth(from) }), cta };
  }
  if (roles.max === 1) return { text: t('В подборке одна роль'), cta };
  return {
    text: t('Выбрано {selected} из {max} ролей', { selected: roles.selected, max: roles.max }),
    cta,
  };
}

export function RoleLimitLine() {
  const [roles, setRoles] = useState<TariffLadderState['roles'] | null>(null);
  useEffect(() => {
    let active = true;
    fetchTariffQuotas()
      .then((summary) => {
        if (active) setRoles(summary.ladder?.roles ?? null);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);
  const line = roles ? roleLimitText(roles) : null;
  if (!line) return null;
  return (
    <p className="lead-sub role-limit" data-role-limit="">
      {line.text}
      {line.cta ? (
        <>
          {' · '}
          <Link to={buildNodePath('t01')}>{line.cta}</Link>
        </>
      ) : null}
    </p>
  );
}
