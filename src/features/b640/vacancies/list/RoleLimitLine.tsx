import { t } from '../../../../../shared/i18n/t';
import { dayMonth } from '../../../../../shared/i18n/dates';
import { useEffect, useState } from 'react';
import { fetchTariffQuotas, type TariffLadderState } from '../../../tariffs/tariffQuotaApi';
import { Link } from '../../kit';
import { buildNodePath } from '../../routes';

export type RoleLimit = TariffLadderState['roles'];

/** Строка под фильтрами, когда роли подбора упёрлись в тариф (макеты B832, R1, R4 и R6). */
export function roleLimitText(roles: RoleLimit): {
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

/** Перед сохранением ролей (B1009): на Free роль меняется раз в месяц — говорим до выбора. */
export function roleChangeText(roles: RoleLimit): ReturnType<typeof roleLimitText> {
  if (roles.max !== 1 || roles.selected === 0) return null;
  const limit = roleLimitText(roles);
  if (!roles.canChange) return limit;
  return { text: t('На Free роль можно менять раз в месяц'), cta: limit?.cta ?? null };
}

/** `undefined` — ещё читается, `null` — предел неизвестен. */
export function useRoleLimit(): RoleLimit | null | undefined {
  const [roles, setRoles] = useState<RoleLimit | null | undefined>(undefined);
  useEffect(() => {
    let active = true;
    fetchTariffQuotas()
      .then((summary) => {
        if (active) setRoles(summary.ladder?.roles ?? null);
      })
      .catch(() => {
        // Без предела экран работает как прежде: причину отказа назовёт сервер.
        if (active) setRoles(null);
      });
    return () => {
      active = false;
    };
  }, []);
  return roles;
}

export function RoleLimitLine({
  textOf = roleLimitText,
}: {
  readonly textOf?: typeof roleLimitText;
}) {
  const roles = useRoleLimit();
  const line = roles ? textOf(roles) : null;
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
