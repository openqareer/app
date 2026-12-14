import { useEffect, useRef } from 'react';
import type { RoleSkillAssessmentCurrent } from '../../skills/roleSkillAssessmentApi';
import { Button, Link, StatusLine } from '../kit';
import { buildNodePath } from '../routes';
import { BlockError, BlockSkeleton } from '../today/parts';
import { BlockedCard } from './SkillMobileParts';
import { skillCheckPath } from './skillCheckModel';
import { useRoleLabel } from './roleLabelContext';
import { useNarrowScreen } from './useNarrowScreen';

export interface SkillStartProps {
  readonly current: RoleSkillAssessmentCurrent;
  readonly busy: boolean;
  readonly failed: boolean;
  /** Роли поиска, которые можно проверить вместо этой. */
  readonly otherRoles: readonly string[];
  readonly onStart: () => void;
  readonly onRetry: () => void;
}

/** Строка, когда проверку этой роли начать нельзя. */
export function blockedLine(
  current: RoleSkillAssessmentCurrent,
  label: (title: string) => string = (title) => title,
): string | null {
  if (current.state === 'role_not_selected') return 'Сначала выберите роль поиска.';
  if (current.state === 'too_few_vacancies') return 'Для этой роли проверки пока нет';
  if (current.state === 'insufficient_requirements')
    return current.collecting
      ? `Требования роли «${label(current.roleTitle)}» ещё собираются из вакансий.`
      : `По роли «${label(current.roleTitle)}» в вакансиях мало требований для проверки.`;
  return null;
}

/** 390 (макет «Состояния»): карточка вместо строки и списка ролей. */
function PhoneBlocked({ current }: { readonly current: RoleSkillAssessmentCurrent }) {
  if (current.state === 'role_not_selected')
    return <BlockedCard title="Сначала выберите роль поиска" action="Выбрать роль" />;
  if (current.state === 'insufficient_requirements' && current.collecting)
    return <BlockedCard title="Требования роли ещё собираются" busy />;
  return <BlockedCard title="Для этой роли проверки пока нет" action="Выбрать другую роль" />;
}

/** Выбор роли на месте: другие роли поиска, иначе — выбор роли поиска в «Карьере». */
function RoleChoice({ roles, pick }: { readonly roles: readonly string[]; readonly pick: string }) {
  const label = useRoleLabel();
  if (roles.length === 0)
    return (
      <div className="actions">
        <Link className="btn sk-pick" to={`${buildNodePath('s09')}?pick=1`}>
          {pick}
        </Link>
      </div>
    );
  return (
    <div className="actions">
      {roles.map((role) => (
        <Link className="btn" key={role} to={skillCheckPath(role)}>
          Проверить «{label(role)}»
        </Link>
      ))}
    </div>
  );
}

/** Проверка готова — первый вопрос открывается сразу, без промежуточного экрана (макет C4). */
function AutoStart({
  busy,
  failed,
  onStart,
}: Pick<SkillStartProps, 'busy' | 'failed' | 'onStart'>) {
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    onStart();
  }, [onStart]);
  if (failed && !busy)
    return <BlockError text="Проверка не началась. Попробуйте ещё раз." onRetry={onStart} />;
  return <BlockSkeleton label="Готовим первый вопрос" rows={3} />;
}

/** Прогон другой роли: проверку этой начинает кандидат. */
function RoleChanged({
  title,
  busy,
  failed,
  onStart,
}: Pick<SkillStartProps, 'busy' | 'failed' | 'onStart'> & { readonly title: string }) {
  const narrow = useNarrowScreen();
  const start = (
    <Button variant="primary" icon="checkc" busy={busy} onClick={onStart}>
      Начать проверку
    </Button>
  );
  return (
    <section className={narrow ? 'skm-card skm-state' : 'lead'} aria-labelledby="sk-title">
      <h2 className={narrow ? undefined : 'lead-title is-long'} id="sk-title">
        Проверка навыков роли «{title}»
      </h2>
      <div className={narrow ? 'skm-dock' : 'actions'}>{start}</div>
      {failed ? <StatusLine state="err" text="Проверка не началась. Попробуйте ещё раз." /> : null}
    </section>
  );
}

/** Вход в проверку: если роль проверить нельзя — строка (390: карточка); иначе сразу вопрос. */
export function SkillStart({
  current,
  busy,
  failed,
  otherRoles,
  onStart,
  onRetry,
}: SkillStartProps) {
  const label = useRoleLabel();
  const narrow = useNarrowScreen();
  const blocked = blockedLine(current, label);
  if (blocked && narrow) return <PhoneBlocked current={current} />;
  if (blocked)
    return (
      <section className="lead" aria-label="Проверка навыков">
        <StatusLine state="wait" text={blocked} />
        <RoleChoice
          roles={otherRoles}
          pick={current.state === 'role_not_selected' ? 'Выбрать роль' : 'Выбрать другую роль'}
        />
      </section>
    );
  if (current.state === 'ready') return <AutoStart busy={busy} failed={failed} onStart={onStart} />;
  if (current.state === 'counting')
    return failed ? (
      <BlockError text="Не удалось загрузить проверку навыков." onRetry={onRetry} />
    ) : (
      <section className="lead" aria-label="Проверка навыков" aria-live="polite">
        <StatusLine state="wait" text="Считаем вакансии роли…" />
      </section>
    );
  if (current.state !== 'role_changed')
    return <BlockError text="Не удалось загрузить проверку навыков." onRetry={onRetry} />;
  const title = label(current.run.roleTitle);
  return <RoleChanged title={title} busy={busy} failed={failed} onStart={onStart} />;
}
