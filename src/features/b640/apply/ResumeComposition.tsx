import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
  type RefObject,
} from 'react';
import { t } from '../../../../shared/i18n/t';
import type {
  ResumeCompositionState,
  ResumeEditDecision,
  ResumeEditsState,
  ResumeItem,
  ResumeItemSection,
} from '../../../../shared/resumeVacancyEdits';
import { apiErrorMessage, CoachApiError } from '../../coach/apiClient';
import { Icon, useToast } from '../kit';

type ListName = 'included' | 'left';

export interface ResumeLists {
  readonly open: Readonly<Record<ListName, boolean>>;
  readonly toggle: (name: ListName, open: boolean) => void;
  /** Раскрыто ли «Ещё N». */
  readonly all: boolean;
  readonly showAll: () => void;
  /** Куда вернуть фокус, когда шаг откроется с новым листом. */
  readonly focus: MutableRefObject<ListName | null>;
}

export function useResumeLists(): ResumeLists {
  const [open, setOpen] = useState<ResumeLists['open']>({ included: false, left: false });
  const [all, setAll] = useState(false);
  const focus = useRef<ListName | null>(null);
  return useMemo(
    () => ({
      open,
      all,
      showAll: () => setAll(true),
      focus,
      toggle: (name, value) =>
        setOpen((current) => (current[name] === value ? current : { ...current, [name]: value })),
    }),
    [open, all],
  );
}

const SECTIONS: Readonly<Record<Exclude<ResumeItemSection, 'experience'>, string>> = {
  projects: t('Проекты'),
  skills: t('Навыки'),
  certifications: t('Сертификаты'),
  courses: t('Курсы'),
};
/** Сколько не вошедших строк видно сразу; вытесненные видны все. */
const LEFT_SHOWN = 5;

interface Group {
  readonly key: string;
  readonly title: string;
  readonly items: readonly ResumeItem[];
}

/** Соседние строки одного места или раздела — под одним заголовком. */
function groupsOf(items: readonly ResumeItem[]): Group[] {
  return items.reduce<Group[]>((groups, item) => {
    const title = item.section === 'experience' ? (item.place?.name ?? '') : SECTIONS[item.section];
    const key = `${item.displaced ? 'gone:' : ''}${item.place?.id ?? item.section}`;
    const last = groups.at(-1);
    return last?.key === key
      ? [...groups.slice(0, -1), { ...last, items: [...last.items, item] }]
      : [...groups, { key, title, items: [item] }];
  }, []);
}

interface RowActions {
  readonly busy: boolean;
  readonly action: 'remove' | 'return';
  /** Строка, которой не нашлось места, и что об этом сказать. */
  readonly refused: { readonly id: string; readonly text: string } | null;
  readonly decide: (decision: ResumeEditDecision) => void;
}

function ProjectNames({
  item,
  busy,
  decide,
}: { readonly item: ResumeItem } & Pick<RowActions, 'busy' | 'decide'>) {
  const { names } = item;
  if (!names) return null;
  return (
    <fieldset className="cv-c-names" aria-busy={busy}>
      <legend className="vh">{item.text}</legend>
      {(['profile', 'place'] as const).map((name) => (
        <label key={name}>
          <input
            type="radio"
            name={item.id}
            checked={names.chosen === name}
            onChange={() => {
              if (!busy) decide({ action: 'projectName', id: item.id, name });
            }}
          />
          <span>{names[name]}</span>
        </label>
      ))}
    </fieldset>
  );
}

function ItemRow({
  item,
  busy,
  action,
  refused,
  decide,
}: RowActions & { readonly item: ResumeItem }) {
  const label = action === 'remove' ? t('Убрать') : t('Вернуть');
  return (
    <li>
      <span>
        {item.text}
        {item.displaced ? (
          <span className="cv-c-why">{t('Убрано, чтобы хватило места')}</span>
        ) : null}
      </span>
      <button
        className="cv-undo"
        type="button"
        aria-label={`${label}: ${item.text}`}
        disabled={busy}
        onClick={() => decide({ action, id: item.id })}
      >
        {label}
      </button>
      {refused?.id === item.id ? (
        <p className="cv-c-err" role="alert">
          {refused.text}
        </p>
      ) : null}
      {action === 'remove' ? <ProjectNames item={item} busy={busy} decide={decide} /> : null}
    </li>
  );
}

function Items({ items, ...actions }: RowActions & { readonly items: readonly ResumeItem[] }) {
  return groupsOf(items).map(({ key, title, items: rows }) => (
    <Fragment key={key}>
      <h3 className="cv-c-h">{title}</h3>
      <ul className="cv-c-list" aria-label={title}>
        {rows.map((item) => (
          <ItemRow key={item.id} item={item} {...actions} />
        ))}
      </ul>
    </Fragment>
  ));
}

interface FoldProps {
  readonly name: ListName;
  readonly title: string;
  readonly lists: ResumeLists;
  readonly summary: RefObject<HTMLElement>;
  readonly children: ReactNode;
}

function Fold({ name, title, lists, summary, children }: FoldProps) {
  return (
    <details
      className="cv-edits cv-c"
      open={lists.open[name]}
      onToggle={(event) => lists.toggle(name, event.currentTarget.open)}
    >
      <summary className="cv-e-sum" ref={summary}>
        {title}
        <Icon name="down" />
      </summary>
      <div className="cv-c-body">{children}</div>
    </details>
  );
}

interface LeftProps extends RowActions {
  readonly items: readonly ResumeItem[];
  readonly lists: ResumeLists;
}

function LeftItems({ items, lists, ...actions }: LeftProps) {
  const { all, showAll } = lists;
  const first = items.filter(({ displaced }) => displaced).length + LEFT_SHOWN;
  const shown = all ? items : items.slice(0, first);
  return (
    <>
      <Items items={shown} {...actions} />
      {shown.length < items.length ? (
        <button className="cv-undo cv-c-more" type="button" onClick={showAll}>
          {t('Ещё {count}', { count: items.length - shown.length })}
        </button>
      ) : null}
    </>
  );
}

const goneOf = (composition: ResumeCompositionState | undefined) =>
  (composition?.left ?? []).filter(({ displaced }) => displaced).map(({ id }) => id);

interface Props {
  readonly composition: ResumeCompositionState;
  readonly lists: ResumeLists;
  /** После решения шаг открывается заново: резюме было одобрено. */
  readonly remounts?: boolean;
  readonly onDecide: (decision: ResumeEditDecision) => Promise<ResumeEditsState>;
}

function useDecide({ composition, lists, onDecide }: Props) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState<RowActions['refused']>(null);
  const decide = async (decision: ResumeEditDecision) => {
    setBusy(true);
    setRefused(null);
    try {
      const before = new Set(goneOf(composition));
      const next = await onDecide(decision);
      if (goneOf(next.composition).some((id) => !before.has(id))) lists.toggle('left', true);
      return true;
    } catch (reason) {
      const text = apiErrorMessage(reason, t('Правка не сохранилась. Повторите.'));
      if ('id' in decision && reason instanceof CoachApiError && reason.code === 'resume_full')
        setRefused({ id: decision.id, text });
      else toast.show({ text });
      return false;
    } finally {
      setBusy(false);
    }
  };
  return { busy, refused, decide };
}

/** Решение кандидата и фокус после него. */
function useFocusedDecide(props: Props) {
  const { lists } = props;
  const { busy, refused, decide } = useDecide(props);
  const included = useRef<HTMLElement>(null);
  const left = useRef<HTMLElement>(null);
  const { focus } = lists;
  const focusList = (name: ListName) =>
    (name === 'left' ? left : included).current?.focus({ preventScroll: true });
  useEffect(() => {
    if (focus.current) focusList(focus.current);
    focus.current = null;
  }, [focus]);
  /** Строка ушла из списка вместе с кнопкой: фокус остаётся у её списка. */
  const from = (name: ListName) => (decision: ResumeEditDecision) => {
    if (props.remounts) focus.current = name;
    void decide(decision).then((saved) => {
      if (!saved) focus.current = null;
      else if (decision.action !== 'projectName') focusList(name);
    });
  };
  return { busy, refused, from, included, left };
}

/** Состав резюме под вакансию: что вошло, что нет и решения кандидата об этом. */
export function ResumeComposition(props: Props) {
  const { composition, lists } = props;
  const { busy, refused, from, included, left } = useFocusedDecide(props);
  return (
    <>
      <Fold name="included" title={t('Состав резюме')} lists={lists} summary={included}>
        <Items
          items={composition.included}
          busy={busy}
          action="remove"
          refused={null}
          decide={from('included')}
        />
        {composition.changed ? (
          <button
            className="cv-undo cv-c-more"
            type="button"
            disabled={busy}
            onClick={() => from('included')({ action: 'reset' })}
          >
            {t('Вернуть как было')}
          </button>
        ) : null}
      </Fold>
      {composition.left.length > 0 ? (
        <Fold
          name="left"
          title={t('Не вошло · {count}', { count: composition.left.length })}
          lists={lists}
          summary={left}
        >
          <LeftItems
            lists={lists}
            items={composition.left}
            busy={busy}
            action="return"
            refused={refused}
            decide={from('left')}
          />
        </Fold>
      ) : null}
    </>
  );
}
