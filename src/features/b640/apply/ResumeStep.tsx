import { t } from '../../../../shared/i18n/t';
import { createPortal } from 'react-dom';
import { useCallback, useEffect, useMemo, useState, useContext, type ReactNode } from 'react';
import {
  DEFAULT_RESUME_TEMPLATE,
  type ResumeEditDecision,
  type ResumeEditsState,
  type ResumeLang,
} from '../../../../shared/resumeVacancyEdits';
import type { ResumeTemplate } from '../../../../shared/resumeBuilder/model';
import type { ResumeDocument } from '../../resume/resumeTypes';
import { apiErrorMessage } from '../../coach/apiClient';
import type {
  ApprovedVacancyLetterResult,
  ShownResumeChoice,
} from '../../vacancies/vacancyLetterApi';
import {
  loadLetterResumePreview,
  type LetterResumePreview,
} from '../../vacancies/vacancyLetterResumePreview';
import { Button, Icon, InfoTip, Link, StatusLine, useToast, PrimaryDemoted } from '../kit';
import { useAsync } from '../responses/data/useAsync';
import { PROFILE_CHANGED } from '../profile/profileChanged';
import { buildNodePath } from '../routes';
import { editsForJob } from './hh/HhResumeEdits';
import { decideResumeEdit, getResumeEdits, saveResumeTemplate } from './model/resumeEditsApi';
import { ResumeEdits } from './ResumeEdits';
import { ResumeComposition, useResumeLists, type ResumeLists } from './ResumeComposition';
import { sheetFromDocument } from '../../../../shared/resumeBuilder/documentSheet';
import { ResumeBar, type ResumeLangControl } from './ResumeBar';
import { ResumePage } from './ResumePage';
import { useResumePeek } from './wide/useResumePeek';
import { WideApplyView } from './inlineApply';

const TITLES: Readonly<Record<LetterResumePreview['kind'], string>> = {
  targeted: t('Резюме под эту вакансию'),
  master: t('Ваше общее резюме'),
  general: t('Ваше общее резюме'),
  none: t('Резюме не из чего собрать'),
};
const KIND_TIPS: Readonly<Partial<Record<LetterResumePreview['kind'], string>>> = {
  general: t('Файл резюме, который вы загрузили.'),
  none: t('В профиле нет мест работы.'),
};
const SKELETON = ['w1', 'w2', 'w3', 'w4', 'w5', 'w2', 'w3', 'w4'] as const;

function ResumeFile({
  document,
  lang,
  template,
  onTemplate,
  approvedId,
}: {
  readonly document: ResumeDocument;
  readonly lang: ResumeLangControl | null;
  readonly template: ResumeTemplate;
  readonly onTemplate: (template: ResumeTemplate) => void;
  readonly approvedId: string | null;
}) {
  const resume = useMemo(() => sheetFromDocument(document), [document]);
  return (
    <>
      <ResumeBar
        resume={resume}
        template={template}
        onTemplate={onTemplate}
        lang={lang}
        approvedId={approvedId}
      />
      {lang?.switching ? (
        <SheetSkeleton label={t('Резюме переводится')} />
      ) : (
        <ResumePage resume={resume} template={template} />
      )}
    </>
  );
}

/** Каркас листа макета o03 (`#cv-busy`): пока лист собирается или переводится. */
function SheetSkeleton({ label }: { readonly label: string }) {
  return (
    <div className="cv-stage">
      <div className="cv-skel" role="region" aria-busy="true" aria-label={label}>
        {SKELETON.map((width, index) => (
          <div className={`ls-bar ${width}`} key={`${width}-${index}`} />
        ))}
      </div>
    </div>
  );
}

interface PendingProps {
  readonly error: string | null;
  readonly onRetry: () => void;
}

function BuildFailed({ error, onRetry }: { readonly error: string; readonly onRetry: () => void }) {
  return (
    <StatusLine
      state="err"
      text={error}
      action={
        <Button size="sm" onClick={onRetry}>
          {t('Повторить')}
        </Button>
      }
    />
  );
}

export function ResumePending({ error, onRetry }: PendingProps) {
  return (
    <section className="lead cv-lead" aria-labelledby="rs-title">
      <h2 className="lead-title is-long" id="rs-title">
        {t('Резюме')}
      </h2>
      {error ? (
        <BuildFailed error={error} onRetry={onRetry} />
      ) : (
        <>
          <SheetSkeleton label={t('Резюме собирается')} />
          <div className="actions">
            <Button variant="primary" icon="check" disabled>
              {t('Одобрить резюме')}
            </Button>
          </div>
        </>
      )}
    </section>
  );
}

export interface ResumeStepProps {
  readonly vacancyId: string;
  readonly approved: ApprovedVacancyLetterResult['resume'] | null;
  /** Резюме уже одобрено на этом шаге. */
  readonly confirmed: boolean;
  /** Одобренное раньше резюме больше не совпадает с профилем (B965). */
  readonly outdated?: boolean;
  /** Одобрено показанное резюме. */
  readonly onConfirm: (choice: ShownResumeChoice | null) => Promise<void>;
  /** Полоса действия страницы (макет o03, от 768); без неё кнопка стоит под листом. */
  readonly dock: HTMLElement | null;
  readonly onDocument: (document: ResumeDocument | null) => void;
  /** Какой лист видит кандидат: с письмом одобряется он (B952). */
  readonly onShown: (choice: ShownResumeChoice | null) => void;
  /** Какие списки состава раскрыты: переживает сборку нового листа. */
  readonly lists?: ResumeLists;
  /** Состав одобренного резюме изменён: его сверяют и одобряют заново. */
  readonly onComposed?: () => void;
}

interface StepActionsProps {
  readonly kind: LetterResumePreview['kind'];
  readonly confirmed: boolean;
  readonly disabled: boolean;
  readonly onConfirm: () => void;
  readonly dock: HTMLElement | null;
  /** Почему просим одобрить: строка прямо над кнопкой, где бы кнопка ни стояла (B965). */
  readonly note?: ReactNode;
  /** «Открыть» рядом с одобрением (v2). */
  readonly extra?: ReactNode;
  readonly awaitsReview?: boolean;
}

/** Что делать, когда резюме нет: проверить факты или добавить опыт в профиле. */
function NoResumeLink({ awaitsReview, demoted }: { awaitsReview?: boolean; demoted: boolean }) {
  return (
    <Link
      className={demoted ? 'btn' : 'btn is-primary'}
      to={buildNodePath(awaitsReview ? 'p06' : 's01')}
    >
      <Icon name={awaitsReview ? 'checkc' : 'profile'} />
      {awaitsReview ? t('Проверить факты') : t('Открыть профиль')}
    </Link>
  );
}

function StepActions(props: StepActionsProps) {
  const { kind, confirmed, disabled, onConfirm, dock, note, extra, awaitsReview } = props;
  // g06s: главная кнопка на странице уже есть.
  const demoted = useContext(PrimaryDemoted);
  // v2: всё на одной странице, «К письму» вести некуда.
  const wide = useContext(WideApplyView) !== null;
  const action =
    kind === 'none' ? (
      <NoResumeLink awaitsReview={awaitsReview} demoted={demoted} />
    ) : (
      <Button
        variant="primary"
        icon="check"
        disabled={disabled || (wide && confirmed)}
        onClick={onConfirm}
      >
        {confirmed ? (wide ? t('Резюме одобрено') : t('К письму')) : t('Одобрить резюме')}
      </Button>
    );
  if (!dock)
    return (
      <>
        {note}
        <div className="actions">
          {action}
          {extra}
        </div>
      </>
    );
  return (
    <>
      {createPortal(
        <>
          {note}
          {action}
        </>,
        dock,
      )}
      {extra ? <div className="actions">{extra}</div> : null}
    </>
  );
}

/** Переключение языка: пока строки переводятся, лист прежний. */
function useLang(
  value: ResumeLang | null | undefined,
  decide: (decision: ResumeEditDecision) => Promise<unknown>,
  reading: boolean,
): ResumeLangControl | null {
  const toast = useToast();
  const [wanted, setWanted] = useState<ResumeLang | null>(null);
  // Решение принято, лист ещё перечитывается: каркас держится до нового листа.
  const [decided, setDecided] = useState(false);
  useEffect(() => {
    if (decided && !reading) {
      setWanted(null);
      setDecided(false);
    }
  }, [decided, reading]);
  if (!value) return null;
  const onChange = async (lang: ResumeLang) => {
    setWanted(lang);
    try {
      await decide({ action: 'lang', lang });
      setDecided(true);
    } catch (reason) {
      toast.show({ text: apiErrorMessage(reason, t('Перевод не собрался. Повторите.')) });
      setWanted(null);
    }
  };
  return {
    value: wanted ?? value,
    busy: wanted !== null || reading,
    switching: wanted !== null,
    onChange: (lang) => void onChange(lang),
  };
}

const NO_EDITS: ResumeEditsState = {
  edits: [],
  lang: null,
  template: DEFAULT_RESUME_TEMPLATE,
};

/** Лист и правки читаются вместе: после решения кандидата лист собирается заново. */
function useResumeStep(vacancyId: string, approved: ResumeStepProps['approved']) {
  const load = useCallback(
    async (signal: AbortSignal) => {
      const preview = await loadLetterResumePreview(vacancyId, approved ?? null, signal);
      // Нет листа — нет правок и шаблона; сбой их чтения лист не закрывает.
      const stored = preview.document
        ? await getResumeEdits(vacancyId, signal).catch(() => NO_EDITS)
        : NO_EDITS;
      const choices =
        preview.kind === 'targeted' ? stored : { ...NO_EDITS, template: stored.template };
      return { preview, choices };
    },
    [vacancyId, approved],
  );
  const { state, reload, setData } = useAsync(load, t('Резюме не собралось.'));
  const reading = state.status === 'loading';
  const [deciding, setDeciding] = useState(false);
  const decide = async (decision: ResumeEditDecision) => {
    setDeciding(true);
    const choices = await decideResumeEdit(vacancyId, decision).finally(() => setDeciding(false));
    setData((current) => ({ ...current, choices }));
    reload();
    return choices;
  };
  return {
    state,
    reload,
    decide,
    deciding,
    lang: useLang(state.data?.choices.lang, decide, reading),
  };
}

function titleOf(preview: LetterResumePreview, edits: ResumeEditsState['edits']): string {
  const active = edits.filter((item) => !item.cancelled).length;
  // B845: места есть, но не проверены — зовём проверить, а не добавлять опыт.
  if (preview.awaitsReview) return t('Проверьте факты');
  return active > 0 ? editsForJob(active) : TITLES[preview.kind];
}

/** «В профиле нет мест работы» при непроверенных местах было бы неправдой. */
const tipOf = (preview: LetterResumePreview): string | undefined =>
  preview.awaitsReview ? undefined : KIND_TIPS[preview.kind];

/** Факты подтвердили или дочиталось резюме из файла — лист собирается заново (B845). */
function useReloadOnProfileChange(reload: () => void) {
  useEffect(() => {
    window.addEventListener(PROFILE_CHANGED, reload);
    return () => window.removeEventListener(PROFILE_CHANGED, reload);
  }, [reload]);
}

/** «Одобрить резюме»: отказ сервера оставляет кандидата на шаге. */
function useConfirm(
  onConfirm: ResumeStepProps['onConfirm'],
  choice: ShownResumeChoice | null,
  reload: () => void,
) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const confirm = () => {
    setBusy(true);
    onConfirm(choice)
      .catch((reason: unknown) => {
        toast.show({ text: apiErrorMessage(reason, t('Резюме не одобрилось. Повторите.')) });
        // Пока его читали, профиль изменился: показываем нынешнее.
        reload();
      })
      .finally(() => setBusy(false));
  };
  return { busy, confirm };
}

/** Шаблон отклика хранит сервер; не сохранился — на листе снова прежний (B975). */
function useTemplate(vacancyId: string, stored: ResumeTemplate = DEFAULT_RESUME_TEMPLATE) {
  const toast = useToast();
  const [saved, setSaved] = useState<ResumeTemplate | null>(null);
  const [chosen, setChosen] = useState<ResumeTemplate | null>(null);
  const choose = (template: ResumeTemplate) => {
    setChosen(template);
    saveResumeTemplate(vacancyId, template).then(
      () => setSaved(template),
      (reason: unknown) => {
        setChosen((current) => (current === template ? null : current));
        toast.show({ text: apiErrorMessage(reason, t('Не удалось сохранить. Повторите.')) });
      },
    );
  };
  return { template: chosen ?? saved ?? stored, choose };
}

interface SheetPeek {
  readonly vacancyId: string;
  readonly preview: LetterResumePreview | undefined;
  readonly stored: ResumeTemplate | undefined;
  readonly lang: ResumeLangControl | null;
  readonly approvedId: string | null;
}

/** Лист резюме с одним шаблоном и в колонке, и в открытом окне. */
function useSheetPeek({ vacancyId, preview, stored, lang, approvedId }: SheetPeek) {
  const { template, choose } = useTemplate(vacancyId, stored);
  const document = preview?.document;
  return useResumePeek(
    document ? (
      <ResumeFile
        document={document}
        lang={lang}
        template={template}
        onTemplate={choose}
        approvedId={approvedId}
      />
    ) : null,
  );
}

/** Одобренное раньше резюме больше не совпадает с профилем: почему просим одобрить ещё раз (B965). */
function OutdatedLine({ shown }: { readonly shown: boolean }) {
  return shown ? (
    <StatusLine state="err" text={t('Профиль изменился, проверьте новое резюме')} />
  ) : null;
}

interface ChangesProps {
  readonly step: Pick<ResumeStepProps, 'approved' | 'lists' | 'onComposed'>;
  readonly choices: ResumeEditsState;
  readonly decide: (decision: ResumeEditDecision) => Promise<ResumeEditsState>;
}

/** Правки под вакансию и состав листа: решения кандидата о резюме. */
function Changes({ step, choices, decide }: ChangesProps) {
  const ownLists = useResumeLists();
  const { edits, composition } = choices;
  const compose = async (decision: ResumeEditDecision) => {
    const next = await decide(decision);
    if (step.approved) step.onComposed?.();
    return next;
  };
  return (
    <>
      {edits.length > 0 ? (
        <ResumeEdits edits={edits} readOnly={Boolean(step.approved)} onDecide={decide} />
      ) : null}
      {composition ? (
        <ResumeComposition
          composition={composition}
          lists={step.lists ?? ownLists}
          remounts={Boolean(step.approved)}
          onDecide={compose}
        />
      ) : null}
    </>
  );
}

/** Шаг «Резюме» (O3): то резюме, которое уйдёт с откликом. */
export function ResumeStep(props: ResumeStepProps) {
  const { vacancyId, approved, confirmed, onConfirm, dock, onDocument, onShown } = props;
  const { state, reload, decide, deciding, lang } = useResumeStep(vacancyId, approved);
  useReloadOnProfileChange(reload);
  const preview = state.data?.preview;
  const edits = state.data?.choices.edits ?? [];
  useEffect(() => onDocument(preview?.document ?? null), [onDocument, preview?.document]);
  const choice = preview?.choice ?? null;
  const { busy, confirm } = useConfirm(onConfirm, choice, reload);
  useEffect(() => onShown(choice), [onShown, choice]);
  const peek = useSheetPeek({
    vacancyId,
    preview,
    stored: state.data?.choices.template,
    lang: approved ? null : lang,
    approvedId: confirmed ? (approved?.documentId ?? null) : null,
  });
  if (!preview) {
    return <ResumePending error={state.status === 'error' ? state.error : null} onRetry={reload} />;
  }
  return (
    <section className="lead cv-lead" aria-labelledby="rs-title">
      <div className="lead-head">
        <h2 className="lead-title is-long" id="rs-title">
          {titleOf(preview, edits)}
        </h2>
        {tipOf(preview) ? <InfoTip label={t('Пояснение')} text={tipOf(preview) ?? ''} /> : null}
      </div>
      <Changes step={props} choices={state.data?.choices ?? NO_EDITS} decide={decide} />
      {state.status === 'error' ? <BuildFailed error={state.error} onRetry={reload} /> : null}
      {peek.sheet}
      {peek.dialog}
      <StepActions
        note={<OutdatedLine shown={Boolean(props.outdated) && !confirmed} />}
        extra={peek.button}
        kind={preview.kind}
        awaitsReview={preview.awaitsReview}
        confirmed={confirmed}
        disabled={busy || deciding || state.status !== 'ready' || Boolean(lang?.busy)}
        onConfirm={confirm}
        dock={dock}
      />
    </section>
  );
}
