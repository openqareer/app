import { t } from '../../../../shared/i18n/t';
import { Button, Link, StatusLine } from '../kit';
import { buildNodePath } from '../routes';
import { roleChangeText, roleLimitText, useRoleLimit } from '../vacancies/list/RoleLimitLine';
import type { PickFailure } from './rolePickFailure';

interface RoleRefusalProps {
  readonly failure: Extract<PickFailure, { kind: 'tariff' }>;
  readonly label: string;
  readonly onReplace: () => void;
  readonly busy?: boolean;
}

/** Отказ тарифа по ролям: поставить новую вместо прежней или перейти к тарифам. */
export function RoleRefusal({ failure, label, onReplace, busy }: RoleRefusalProps) {
  const roles = useRoleLimit();
  const locked = roles?.canChange === false;
  const until = failure.replaceable && roles && locked ? roleLimitText(roles)?.text : null;
  const note = failure.replaceable && roles && !locked ? roleChangeText(roles)?.text : null;
  return (
    <>
      <StatusLine
        state="err"
        className="cr-refusal"
        text={until ?? failure.text}
        action={
          <>
            {failure.replaceable && !locked ? (
              <Button busy={busy} onClick={onReplace}>
                {label}
              </Button>
            ) : null}
            <Link className="row-act" to={buildNodePath('t01')}>
              {failure.exit}
            </Link>
          </>
        }
      />
      {note ? <p className="lead-sub role-limit">{note}</p> : null}
    </>
  );
}

export const replaceRoleLabel = (): string => t('Заменить роль');
