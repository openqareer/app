import { t } from '../../../../shared/i18n/t';
import { Button, StatusLine } from '../kit';
import { RoleLimitLine, roleChangeText } from '../vacancies/list/RoleLimitLine';
import { replaceRoleLabel, RoleRefusal } from './RoleRefusal';
import { searchButtonLabel, type RolePick } from './useRolePick';

export interface RolePickStatusProps {
  readonly pick: RolePick;
  /** Показывать «Повторить» (только когда повтор может помочь). */
  readonly retry?: boolean;
}

/** До сохранения — как часто роль можно менять; после отказа — причина и выход: тарифы или повтор. */
export function RolePickStatus({ pick, retry = false }: RolePickStatusProps) {
  const { failure } = pick;
  if (pick.state !== 'error' || !failure) return <RoleLimitLine textOf={roleChangeText} />;
  if (failure.kind === 'tariff') {
    const { title, chosen } = pick.single;
    return (
      <RoleRefusal
        failure={failure}
        label={chosen ? replaceRoleLabel() : searchButtonLabel([title])}
        onReplace={() => void pick.searchSingle()}
      />
    );
  }
  const action =
    failure.kind === 'retry' && retry ? (
      <Button onClick={() => void pick.search()}>{t('Повторить')}</Button>
    ) : null;
  return <StatusLine state="err" text={failure.text} action={action} />;
}
