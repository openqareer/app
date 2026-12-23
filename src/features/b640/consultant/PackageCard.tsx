import { useEffect, useId, useRef, useState, type RefObject } from 'react';
import type { ProfilePackageDecision, ProfilePackageView } from '../../../../shared/profilePackage';
import { t } from '../../../../shared/i18n/t';
import { CoachApiError } from '../../coach/apiClient';
import { Icon } from '../kit/Icon';
import { buildNodePath } from '../routes';
import { Link } from '../shell/Link';
import type { PackageAction } from './consultantApi';
import {
  canApply,
  decisionOf,
  isOff,
  packageSections,
  toggled,
  withEdit,
  type PackageDraft,
  type PackageSection,
} from './packageModel';
import { PackageLine } from './PackageLine';
import { ErrorRow } from './parts';

export type ActOnPackage = (
  id: string,
  action: PackageAction,
  decision?: ProfilePackageDecision,
) => Promise<void>;

export interface PackageCardProps {
  readonly item: ProfilePackageView;
  readonly onAct: ActOnPackage;
  readonly draft: PackageDraft;
  readonly onDraft: (draft: PackageDraft) => void;
}

interface Failure {
  readonly text: string;
  /** Что не прошло; пусто — повтор того же не поможет. */
  readonly action?: PackageAction;
}

interface Act {
  readonly busy: boolean;
  readonly failure: Failure | null;
  readonly run: (action: PackageAction, decision?: ProfilePackageDecision) => void;
  /** Нажатая кнопка исчезает вместе с состоянием: фокус переходит на то, что встало на её место. */
  readonly place: RefObject<HTMLElement>;
}

/** Действие с пакетом: ожидание на кнопках, отказ — строкой с «Повторить» на месте. */
function useAct({ item, onAct }: Pick<PackageCardProps, 'item' | 'onAct'>): Act {
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<Failure | null>(null);
  const place = useRef<HTMLElement>(null);
  const pressed = useRef(false);
  useEffect(() => {
    if (pressed.current) place.current?.focus({ preventScroll: true });
    pressed.current = false;
  }, [item.status]);
  async function act(action: PackageAction, decision?: ProfilePackageDecision) {
    pressed.current = true;
    setBusy(true);
    setFailure(null);
    try {
      await onAct(item.id, action, decision);
    } catch (error) {
      pressed.current = false;
      // Текст не подошёл: повтор того же не поможет, строку надо поправить.
      const invalid = error instanceof CoachApiError && error.code === 'invalid_package_edit';
      setFailure(
        invalid
          ? { text: t('Проверьте текст правок.') }
          : {
              text: action === 'apply' ? t('Не внеслось') : t('Не получилось'),
              action,
            },
      );
    } finally {
      setBusy(false);
    }
  }
  return { busy, failure, place, run: (action, decision) => void act(action, decision) };
}

function Preparing() {
  return (
    <section className="ec pk" aria-busy="true" aria-label={t('Готовлю правки профиля')}>
      <p className="ec-title pk-head typing" role="status">
        <span className="dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        {t('Готовлю правки профиля')}
      </p>
      <div className="pk-sk" aria-hidden="true">
        <span className="pk-bar" />
        <span className="pk-bar" />
        <span className="pk-bar" />
        <span className="pk-bar" />
      </div>
    </section>
  );
}

interface SectionProps {
  readonly section: PackageSection;
  readonly draft: PackageDraft;
  readonly busy: boolean;
  readonly onDraft: (draft: PackageDraft) => void;
}

function Section({ section, draft, busy, onDraft }: SectionProps) {
  const titleId = useId();
  return (
    <section className="pk-sec" aria-labelledby={titleId}>
      <h4 className="pk-h" id={titleId}>
        {section.title}
      </h4>
      {section.kind === 'skill' ? (
        <ul className="pk-skills">
          {section.lines.map((line) => (
            <li key={line.id}>
              <button
                className="chip"
                type="button"
                aria-pressed={!isOff(line, draft)}
                disabled={busy}
                onClick={() => onDraft(toggled(line, draft))}
              >
                {line.text}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="pk-list">
          {section.lines.map((line) => (
            <PackageLine
              key={line.id}
              line={line}
              edited={draft.edits.get(line.id)}
              off={isOff(line, draft)}
              busy={busy}
              onToggle={() => onDraft(toggled(line, draft))}
              onEdit={(text) => onDraft(withEdit(line.id, text, draft))}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

interface ProposedProps extends Omit<PackageCardProps, 'onAct'> {
  readonly act: Act;
}

/** Пакет ждёт решения: всё вносится одним нажатием, любую строку можно поправить или исключить. */
function Proposed({ item, act, draft, onDraft }: ProposedProps) {
  const titleId = useId();
  const { busy, failure, run, place } = act;
  const apply = () => run('apply', decisionOf(item.lines, draft));
  const count = item.lines.filter((line) => !isOff(line, draft)).length;
  return (
    <section
      className="ec pk"
      data-pack={item.lines.length > 1 ? 'many' : 'one'}
      aria-labelledby={titleId}
      aria-busy={busy}
      tabIndex={-1}
      ref={place}
    >
      <h3 className="ec-title pk-head" id={titleId}>
        {item.lines.length > 1
          ? t('Правки профиля · {count}', { count })
          : t('Правка профиля')}
      </h3>
      {packageSections(item.lines).map((section) => (
        <Section key={section.key} section={section} draft={draft} busy={busy} onDraft={onDraft} />
      ))}
      {failure ? (
        <ErrorRow
          text={failure.text}
          onRetry={failure.action === 'dismiss' ? () => run('dismiss') : failure.action && apply}
        />
      ) : null}
      <div className="msg-acts act-row pk-acts">
        <button
          className="btn is-primary"
          type="button"
          disabled={busy || !canApply(item.lines, draft)}
          onClick={apply}
        >
          {t('Внести в профиль')}
        </button>
        <button
          className="btn is-line"
          type="button"
          disabled={busy}
          onClick={() => run('dismiss')}
        >
          {t('Не нужно')}
        </button>
      </div>
    </section>
  );
}

/** Итог на месте карточки: внесено с отменой или отменено с возвратом. */
function Settled({ item, act }: { readonly item: ProfilePackageView; readonly act: Act }) {
  const applied = item.status === 'applied';
  const { busy, failure, run, place } = act;
  const back = () => run(applied ? 'revert' : 'restore');
  return (
    <>
      <p
        className="res-row pk-done"
        role="status"
        tabIndex={-1}
        ref={place as RefObject<HTMLParagraphElement>}
      >
        <Icon name="check" />
        <span className="res-t">
          {applied
            ? t('Внесено: {count}', { count: item.appliedCount ?? 0 })
            : t('Правки отменены')}
        </span>
        {applied ? (
          <Link className="res-act" to={buildNodePath('s01')}>
            {t({ id: 'consultant.package.toProfile', message: 'В профиль' })}
          </Link>
        ) : null}
        <button
          className="res-act"
          type="button"
          disabled={busy}
          onClick={back}
        >
          {applied ? t('Отменить') : t('Вернуть')}
        </button>
      </p>
      {failure ? <ErrorRow text={failure.text} onRetry={back} /> : null}
    </>
  );
}

/** B930: правки профиля из рассказа одним пакетом (макеты k11a–k11h). */
export function PackageCard({ item, onAct, draft, onDraft }: PackageCardProps) {
  const act = useAct({ item, onAct });
  switch (item.status) {
    case 'preparing':
      return <Preparing />;
    case 'failed':
      return (
        <ErrorRow
          text={t('Не удалось подготовить правки')}
          onRetry={act.busy ? undefined : () => act.run('retry')}
        />
      );
    case 'proposed':
      // Один вопрос без строк: он уже стоит в ответе, вносить нечего.
      return item.lines.length > 0 ? (
        <Proposed item={item} act={act} draft={draft} onDraft={onDraft} />
      ) : null;
    default:
      return <Settled item={item} act={act} />;
  }
}
