import { t } from '../../../../shared/i18n/t';

/** «Ещё 3 роли» — кнопка раскрытия списка. */
export const moreRoles = (count: number): string =>
  t('{count, plural, one {Ещё # роль} few {Ещё # роли} many {Ещё # ролей} other {Ещё # роли}}', {
    count,
  });

/** «Ещё 3 роли по вашему профилю» — заголовок остальных ролей сравнения. */
export const moreProfileRoles = (count: number): string =>
  t(
    '{count, plural, one {Ещё # роль по вашему профилю} few {Ещё # роли по вашему профилю} many {Ещё # ролей по вашему профилю} other {Ещё # роли по вашему профилю}}',
    { count },
  );

export const pickedRoles = (count: number): string =>
  t(
    '{count, plural, one {Выбрано # роль} few {Выбрано # роли} many {Выбрано # ролей} other {Выбрано # роли}}',
    { count },
  );
