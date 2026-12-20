import { t } from '../../../../shared/i18n/t';
import { useState } from 'react';
import type { RoleSkillAssessmentRun } from '../../../../server/domain/roleSkillAssessment';
import { ResultLine } from '../kit';
import { buildNodePath, type B640Node } from '../routes';
import { useShell } from '../shell/ShellContext';
import { BlockError, BlockSkeleton } from '../today/parts';
import { pageAttrs } from './careerPaths';
import { caseCriteriaLabels, casePosition, dialoguePosition } from './skillCheckModel';
import { SkillDoneDesk, SkillQuestionDesk, SkillResultDesk } from './SkillDesk';
import { SkillToast } from './SkillMobileParts';
import { SkillQuestion, type SkillQuestionProps } from './SkillQuestion';
import { SkillResult } from './SkillResult';
import { useNarrowScreen } from './useNarrowScreen';
import { SkillStart } from './SkillStart';
import { SkillSuggestions } from './SkillSuggestions';
import { hasNoSuggestions, useSkillCheck, type SkillCheck } from './useSkillCheck';
import { loadSkillRoles, loadSkillRolesOnDemand } from './careerApi';
import { useLoad } from '../today/useLoad';
import { RoleTitlesProvider } from './roleLabelContext';

/** Строка «Добавлено в профиль»: по ходу кейсов и в «Итоге», как в макете. */
function ProfileAdded({ check }: { readonly check: SkillCheck }) {
  const narrow = useNarrowScreen();
  const change = check.run?.profileChange;
  const status = check.run?.status;
  const shown = status === 'cases' || status === 'complete';
  if (!change?.memoryIds.length || change.revertedAt || !shown) return null;
  const text = t('Добавлено в профиль · {count}', { count: change.memoryIds.length });
  const undo = () => void check.actions.rollbackSuggestions();
  if (narrow) return <SkillToast text={text} action={t('Отменить')} onAction={undo} />;
  // Итог (макет career-skills): тёмная плашка с «Отменить» над карточкой.
  if (status === 'complete')
    return (
      <div className="sk-toast" role="status">
        <span>{text}</span>
        <button className="btn is-quiet" type="button" onClick={undo}>
          {t('Отменить')}
        </button>
      </div>
    );
  return <ResultLine text={text} onUndo={undo} />;
}

function Done({
  run,
  onCheck,
}: {
  readonly run: RoleSkillAssessmentRun;
  readonly onCheck: (caseId: string) => void;
}) {
  const narrow = useNarrowScreen();
  return <SkillDoneDesk run={run} compact={narrow} onCheck={onCheck} />;
}

/** Один вопрос, две разметки: 390 — `SkillQuestion`, шире — карточка career-skills.html. */
function Question(props: SkillQuestionProps) {
  const narrow = useNarrowScreen();
  return narrow ? <SkillQuestion {...props} /> : <SkillQuestionDesk {...props} />;
}

const MODEL_ACTIONS = new Set(['evaluation', 'discussion', 'appeal']);

function QuestionStep({
  check,
  onLater,
}: {
  readonly check: SkillCheck;
  readonly onLater: () => void;
}) {
  const { run, state, actions, activeCase } = check;
  if (!run) return null;
  const modelFailed =
    run.status === 'model_error' && MODEL_ACTIONS.has(run.modelError?.action ?? '');
  const failed = Boolean(state.error) || modelFailed;
  const retry = () => void (modelFailed ? actions.retryModel() : check.answerCase());
  if (run.status === 'dialogue')
    return (
      <Question
        position={dialoguePosition(run)}
        title={run.dialogueQuestions[run.currentDialogueIndex] ?? ''}
        answer={state.dialogueAnswer}
        busy={state.busy}
        failed={failed}
        onChange={(dialogueAnswer) => actions.patch({ dialogueAnswer })}
        onSubmit={() => void actions.submitDialogue(state.dialogueAnswer)}
        onRetry={() => void actions.submitDialogue(state.dialogueAnswer)}
        onLater={onLater}
      />
    );
  if (!activeCase) return <Done run={run} onCheck={check.openCase} />;
  return (
    <Question
      position={casePosition(run, activeCase)}
      title={activeCase.assessmentCase.prompt}
      criteria={caseCriteriaLabels()}
      answer={state.caseAnswer}
      busy={state.busy}
      failed={failed}
      onChange={actions.changeCaseAnswer}
      onSubmit={() => void check.answerCase()}
      onRetry={retry}
      onLater={onLater}
    />
  );
}

function ResultStep({
  check,
  onFinish,
}: {
  readonly check: SkillCheck;
  readonly onFinish: () => void;
}) {
  const { run, state, actions, resultCase } = check;
  const narrow = useNarrowScreen();
  if (!run || !resultCase?.evaluation) return null;
  const props = {
    position: casePosition(run, resultCase),
    record: { ...resultCase, evaluation: resultCase.evaluation },
    busy: state.busy,
    failed: Boolean(state.error),
    onNext: () => void check.nextAfterResult(true),
    onAgain: check.answerAgain,
    onAppeal: (reason: string) => actions.appealCase(reason, resultCase.assessmentCase.id),
    onSkip: () => void check.nextAfterResult(false),
    onFinish,
    appealPending: check.appealPending,
    onWithdraw: () => void check.withdrawAppeal(),
    onFacts: (ids: readonly string[]) =>
      void actions.addCaseFacts(resultCase.assessmentCase.id, ids),
  };
  return narrow ? <SkillResult {...props} /> : <SkillResultDesk {...props} />;
}

function RunStep({ check, onLater }: { readonly check: SkillCheck; readonly onLater: () => void }) {
  const { run, state, actions, resultCase } = check;
  // «Завершить и посмотреть итог»: итог до последнего кейса, только в этом просмотре.
  const [finished, setFinished] = useState(false);
  const recheck = (caseId: string) => {
    setFinished(false);
    check.openCase(caseId);
  };
  if (!run) return null;
  if (finished) return <Done run={run} onCheck={recheck} />;
  if (resultCase?.evaluation)
    return <ResultStep check={check} onFinish={() => setFinished(true)} />;
  if (hasNoSuggestions(run))
    return state.error ? (
      <BlockError
        text={t('Не удалось перейти к кейсам.')}
        onRetry={() => void actions.saveSuggestions()}
      />
    ) : (
      <BlockSkeleton label={t('Загружаем кейс')} rows={4} />
    );
  const suggestionsFailed =
    run.status === 'model_error' && run.modelError?.action === 'suggestions';
  if (run.status === 'suggestions' || suggestionsFailed)
    return (
      <SkillSuggestions
        run={run}
        state={state}
        onToggle={(id, accepted, statement) =>
          actions.patch({
            suggestionDrafts: { ...state.suggestionDrafts, [id]: { accepted, statement } },
          })
        }
        onSave={() => void actions.saveSuggestions()}
        onSkip={() =>
          void (suggestionsFailed ? actions.skipSuggestions() : actions.declineSuggestions())
        }
        onRetry={() => void actions.retryModel()}
      />
    );
  if (run.status === 'complete' && !check.state.caseEditing)
    return <Done run={run} onCheck={check.openCase} />;
  return <QuestionStep check={check} onLater={onLater} />;
}

function Body({
  check,
  onLater,
  otherRoles,
}: {
  readonly check: SkillCheck;
  readonly onLater: () => void;
  readonly otherRoles: readonly string[];
}) {
  const { state, actions } = check;
  if (state.loading && !state.current)
    return <BlockSkeleton label={t('Загружаем проверку')} rows={4} />;
  if (!state.current)
    return (
      <BlockError
        text={t('Не удалось загрузить проверку навыков.')}
        onRetry={() => void actions.loadCurrent()}
      />
    );
  const startable = !check.run || state.current.state === 'role_changed';
  if (startable)
    return (
      <SkillStart
        current={state.current}
        busy={state.busy}
        failed={Boolean(state.error)}
        otherRoles={otherRoles}
        onStart={() => void actions.start()}
        onRetry={() => void actions.loadCurrent()}
      />
    );
  return (
    <>
      <ProfileAdded check={check} />
      <RunStep check={check} onLater={onLater} />
    </>
  );
}

/** C04: вопросы о роли, кейсы и итог кейса (C4b) на месте. */
function CheckPage({
  node,
  role,
  searchTitles,
}: {
  readonly node: B640Node;
  readonly role: string | undefined;
  readonly searchTitles: readonly string[];
}) {
  const { navigate } = useShell();
  const narrow = useNarrowScreen();
  const check = useSkillCheck(role);
  const current = check.state.current;
  const shownRole = current && 'roleTitle' in current ? current.roleTitle : role;
  const otherRoles = searchTitles.filter(
    (title) => title.trim().toLocaleLowerCase('ru') !== shownRole?.trim().toLocaleLowerCase('ru'),
  );
  const later = async () => {
    if (check.state.caseDraftDirty) await check.actions.saveCaseDraft();
    navigate(buildNodePath('s09'));
  };
  return (
    <div className="page" {...pageAttrs(node, check.resultCase ? 'c04b' : undefined)}>
      <div className={narrow ? 'skm' : 'sk-col'}>
        <Body check={check} onLater={() => void later()} otherRoles={otherRoles} />
      </div>
    </div>
  );
}

/**
 * C04 «Проверка навыков». Без роли в адресе берётся первая роль поиска, проверку которой
 * можно начать: иначе вкладка открывала роль без требований и вела в тупик (B645).
 * B839: на 390 статусы всех ролей не читаются — открывается первая, другие по нажатию.
 */
export function SkillCheckScreen({ node }: { readonly node: B640Node }) {
  const { search } = useShell();
  const param = new URLSearchParams(search).get('role') ?? undefined;
  const narrow = useNarrowScreen();
  const roles = useLoad(narrow ? loadSkillRolesOnDemand : loadSkillRoles);
  if (roles.state === 'loading')
    return (
      <div className="page" {...pageAttrs(node)}>
        <div className="col">
          <BlockSkeleton label={t('Загружаем проверку')} rows={4} />
        </div>
      </div>
    );
  const titles = roles.state === 'ready' ? roles.data.checkable : [];
  const role = param ?? (roles.state === 'ready' ? (roles.data.ready ?? titles[0]) : undefined);
  return (
    <RoleTitlesProvider titlesRu={roles.state === 'ready' ? roles.data.titlesRu : undefined}>
      <CheckPage key={role ?? ''} node={node} role={role} searchTitles={titles} />
    </RoleTitlesProvider>
  );
}
