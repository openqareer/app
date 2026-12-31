import { t } from '../../../../shared/i18n/t';
import { Button, Link, StatusLine } from '../kit';
import { buildNodePath } from '../routes';
import { RoleLimitLine, roleChangeText } from '../vacancies/list/RoleLimitLine';
import type { RolePick } from './useRolePick';

export interface RolePickStatusProps {
  readonly pick: RolePick;
  /** Показывать «Повторить» (только когда повтор может помочь). */
  readonly retry?: boolean;
}

/** До сохранения — как часто роль можно менять; после отказа — причина и выход: тарифы или повтор. */
export function RolePickStatus({ pick, retry = false }: RolePickStatusProps) {
  const { failure } = pick;
  if (pick.state !== 'error' || !failure) return <RoleLimitLine textOf={roleChangeText} />;
  let action = null;
  if (failure.kind === 'tariff') {
    action = (
      <Link className="row-act" to={buildNodePath('t01')}>
        {failure.exit}
      </Link>
    );
  } else if (failure.kind === 'retry' && retry) {
    action = <Button onClick={() => void pick.search()}>{t('Повторить')}</Button>;
  }
  return <StatusLine state="err" text={failure.text} action={action} />;
}
