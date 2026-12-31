import { t } from '../../../../shared/i18n/t';
import { useId, useState } from 'react';
import {
  enableCandidateAutomation,
  pauseCandidateAutomation,
  saveCandidateAutomationSchedule,
  updateCandidateAutomationRules,
  type CandidateAutomationSnapshot,
} from '../../automation/automationApi';
import { apiErrorMessage } from '../../coach/apiClient';
import { Button, Dialog, Icon, Link, SegControl, StatusLine } from '../kit';
import { loadCampaign } from '../career/careerApi';
import { DateInput } from '../kit/DateInput';
import { buildNodePath } from '../routes';
import type { FormAnswers } from '../../../../shared/formAnswers';
import { FormAnswerFields } from './FormAnswerFields';
import { MatchCount } from './MatchCount';
import { RenewMandate } from './RenewMandate';
import { WorkCountriesLine } from './WorkCountriesLine';
import { useAsync } from './data/useAsync';
import { automationRoleOptions, type AutomationRoleOption } from './model/automationRoles';
import {
  consentsToGrant,
  dayLimitMax,
  missingConsents,
  pauseDays,
  platformChoice,
  platformLabel,
  splitDayLimit,
  type AutomationPlatform,
  type AutomationView,
} from './model/automationView';

type LetterMode = 'automatic' | 'approval_required';

const letterOptions = () => [
  { value: 'automatic', label: t('Отправлять сразу') },
  { value: 'approval_required', label: t('Сначала мне на одобрение') },
] as const;

const sheetTitle = () => t('Настроить автоотклики');

export interface AutomationSheetProps {
  readonly open: boolean;
  readonly snapshot: CandidateAutomationSnapshot;
  readonly view: AutomationView;
  /** Согласие на отклики старое: автоотклики по нему не уходят. */
  readonly outdated?: boolean;
  /** Открыто кнопкой «Ответить» из строки очереди. */
  readonly startAtAnswers?: boolean;
  readonly onClose: () => void;
  readonly onSaved: () => void;
  /** Сохранение оборвалось на середине: часть настроек уже на сервере. */
  readonly onFailed: () => void;
}

export interface AutomationDraft {
  readonly roles: readonly string[];
  readonly platforms: readonly AutomationPlatform[];
  readonly dayLimit: string;
  readonly letter: LetterMode;
  readonly pauseUntil: string;
  readonly formAnswers: FormAnswers;
  /** Отметка согласия; нужна, только пока согласий нет (B645). */
  readonly consent: boolean;
}

/** Что не так в настройках; null — можно сохранять. */
export function validateAutomationDraft(
  draft: AutomationDraft,
  hasRoles: boolean,
  needsConsent = false,
): string | null {
  if (hasRoles && draft.roles.length === 0) return t('Оставьте хотя бы одну роль.');
  if (draft.platforms.length === 0) return t('Выберите хотя бы одну площадку.');
  const limit = Number(draft.dayLimit);
  const max = dayLimitMax(draft.platforms);
  if (!Number.isInteger(limit) || limit < draft.platforms.length || limit > max) {
    return t('Лимит в день — от {min} до {max}.', {
      min: draft.platforms.length,
      max,
    });
  }
  if (draft.pauseUntil && pauseDays(draft.pauseUntil) === null) {
    return t('Дата паузы — с завтрашнего дня и не дальше года.');
  }
  if (needsConsent && !draft.consent) return t('Отметьте согласие, чтобы включить автоотклики.');
  return null;
}

async function saveAutomation(
  draft: AutomationDraft,
  snapshot: CandidateAutomationSnapshot,
  view: AutomationView,
): Promise<void> {
  const { settings, schedule } = snapshot;
  const atOnce = draft.letter === 'automatic';
  const grant = consentsToGrant(view, draft.consent, atOnce);
  // Первое включение записывает согласия и режим вместе (ниже); дальше режим меняется с правилами.
  const acceptAutomatic = atOnce && !view.automaticConsented && draft.consent;
  await updateCandidateAutomationRules(
    { ...settings.rules, roles: [...draft.roles], platforms: [...draft.platforms], formAnswers: draft.formAnswers },
    !grant && view.canSendAtOnce
      ? { mode: draft.letter, ...(acceptAutomatic ? { acceptAutomatic: true as const } : {}) }
      : {},
  );
  await saveCandidateAutomationSchedule({
    ...schedule,
    dailyLimits: splitDayLimit(Number(draft.dayLimit), draft.platforms, schedule.dailyLimits),
  });
  if (grant) await enableCandidateAutomation({ mode: draft.letter, consentKeys: grant });
  const days = draft.pauseUntil ? pauseDays(draft.pauseUntil) : null;
  if (days !== null) await pauseCandidateAutomation(days);
}

interface ChecksProps<T extends string> {
  readonly idPrefix: string;
  readonly legend: string;
  readonly options: readonly { readonly value: T; readonly label: string }[];
  readonly selected: readonly T[];
  readonly onChange: (selected: readonly T[]) => void;
}

function CheckList<T extends string>({
  idPrefix,
  legend,
  options,
  selected,
  onChange,
}: ChecksProps<T>) {
  return (
    <fieldset className="au3-f">
      <legend className="au3-l">{legend}</legend>
      <ul className="vt-opts">
        {options.map((option, index) => (
          <li key={option.value}>
            <label className="vt-opt" htmlFor={`${idPrefix}-${index}`}>
              <input
                type="checkbox"
                id={`${idPrefix}-${index}`}
                checked={selected.includes(option.value)}
                onChange={(event) => {
                  const on = event.currentTarget.checked;
                  onChange(
                    options
                      .map((item) => item.value)
                      .filter((value) => (value === option.value ? on : selected.includes(value))),
                  );
                }}
              />
              <span className="vt-opt-t">{option.label}</span>
            </label>
          </li>
        ))}
      </ul>
    </fieldset>
  );
}

interface FieldsProps {
  readonly id: string;
  readonly draft: AutomationDraft;
  readonly setDraft: (draft: AutomationDraft) => void;
  readonly roles: readonly AutomationRoleOption[];
  readonly platforms: readonly AutomationPlatform[];
  readonly canSendAtOnce: boolean;
  /** Ответы и счёт вакансий есть только там, где отклики отправляет приложение. */
  readonly hasForms: boolean;
  readonly startAtAnswers: boolean;
}

function DayLimitField({ id, draft, setDraft }: Pick<FieldsProps, 'id' | 'draft' | 'setDraft'>) {
  return (
    <div className="au3-f">
      <label className="au3-l" htmlFor={`${id}-day`}>
        {t('Лимит в день')}
      </label>
      <input
        className="au3-in num"
        id={`${id}-day`}
        type="number"
        inputMode="numeric"
        min={1}
        max={dayLimitMax(draft.platforms)}
        value={draft.dayLimit}
        onChange={(event) => setDraft({ ...draft, dayLimit: event.currentTarget.value })}
      />
    </div>
  );
}

function PauseField({ id, draft, setDraft }: Pick<FieldsProps, 'id' | 'draft' | 'setDraft'>) {
  return (
    <div className="au3-f">
      <label className="au3-l" htmlFor={`${id}-pause`}>
        {t('Пауза до')} <span className="au3-opt">{t('необязательно')}</span>
      </label>
      <DateInput
        className="au3-in"
        id={`${id}-pause`}
        value={draft.pauseUntil}
        onChange={(pauseUntil) => setDraft({ ...draft, pauseUntil })}
      />
    </div>
  );
}

function SheetFields({ id, draft, setDraft, roles, platforms, canSendAtOnce, hasForms, startAtAnswers }: FieldsProps) {
  return (
    <>
      {roles.length > 0 ? (
        <CheckList
          idPrefix={`${id}-r`}
          legend={t('Роли')}
          options={roles}
          selected={draft.roles}
          onChange={(next) => setDraft({ ...draft, roles: next })}
        />
      ) : null}
      <CheckList
        idPrefix={`${id}-s`}
        legend={t('Площадки')}
        options={platforms.map((platform) => ({ value: platform, label: platformLabel(platform) }))}
        selected={draft.platforms}
        onChange={(next) => setDraft({ ...draft, platforms: next })}
      />
      {hasForms ? <MatchCount roles={draft.roles} platforms={draft.platforms} /> : null}
      <DayLimitField id={id} draft={draft} setDraft={setDraft} />
      {canSendAtOnce ? (
        <fieldset className="au3-f">
          <legend className="au3-l">{t('Письмо')}</legend>
          <SegControl
            label={t('Письмо')}
            name={`${id}-let`}
            value={draft.letter}
            options={letterOptions()}
            onChange={(letter) => setDraft({ ...draft, letter })}
          />
        </fieldset>
      ) : null}
      {hasForms ? (
        <FormAnswerFields
          id={id}
          answers={draft.formAnswers}
          onChange={(formAnswers) => setDraft({ ...draft, formAnswers })}
          startAtOpen={startAtAnswers}
        />
      ) : null}
      <PauseField id={id} draft={draft} setDraft={setDraft} />
    </>
  );
}

/** Лист на тарифе без автооткликов (A4f). */
function PlanSheet({ open, onClose }: Pick<AutomationSheetProps, 'open' | 'onClose'>) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={sheetTitle()}
      footer={
        <>
          <Link className="btn is-primary" to={buildNodePath('t03')} onClick={onClose}>
            <Icon name="wallet" />
            {t('Перейти на Max')}
          </Link>
          <Button variant="quiet" icon="close" onClick={onClose}>
            {t('Отмена')}
          </Button>
        </>
      }
    >
      <p className="au3-free">
        <b>{t('Автоотклики на Max')}</b>
      </p>
    </Dialog>
  );
}

interface FooterProps {
  readonly busy: boolean;
  readonly onSave: () => void;
  readonly onClose: () => void;
}

function SaveFooter({ busy, onSave, onClose }: FooterProps) {
  return (
    <>
      <Button variant="primary" icon="check" busy={busy} onClick={onSave}>
        {t('Сохранить')}
      </Button>
      <Button variant="quiet" icon="close" onClick={onClose}>
        {t('Отмена')}
      </Button>
    </>
  );
}

/** Кандидат отмечает ровно то, что запишется: у «Отправлять сразу» своё согласие (B922). */
function consentText(missing: readonly string[]): string {
  if (!missing.includes('automatic_submission')) {
    return t('Разрешаю готовить отклики, отправлять их после моего одобрения и присылать уведомления');
  }
  return missing.length === 1
    ? t('Разрешаю отправлять подходящие отклики без отдельного одобрения каждого, в рамках выбранных правил и тарифных лимитов')
    : t('Разрешаю готовить отклики, отправлять подходящие без отдельного одобрения каждого, в рамках выбранных правил и тарифных лимитов, и присылать уведомления');
}

/** Согласие на автоотклики: без него включить нельзя (B645). */
function ConsentCheck({
  id,
  draft,
  setDraft,
  missing,
}: Pick<FieldsProps, 'id' | 'draft' | 'setDraft'> & { readonly missing: readonly string[] }) {
  return (
    <label className="vt-opt" htmlFor={`${id}-consent`}>
      <input
        type="checkbox"
        id={`${id}-consent`}
        checked={draft.consent}
        onChange={(event) => setDraft({ ...draft, consent: event.currentTarget.checked })}
      />
      <span className="vt-opt-t">{consentText(missing)}</span>
    </label>
  );
}

/** Роли поиска не прочитались — остаются роли правил. */
function useRoleOptions(ruleRoles: readonly string[]): readonly AutomationRoleOption[] {
  const campaign = useAsync(loadCampaign, '').state.data;
  return automationRoleOptions(ruleRoles, campaign?.roles.value ?? [], campaign?.titlesRu);
}

const draftOf = ({ settings: { rules, mode }, autoApply }: AutomationSheetProps['snapshot'], dayLimit: number): AutomationDraft => ({
  roles: rules.roles,
  platforms: rules.platforms,
  dayLimit: String(dayLimit || rules.platforms.length),
  letter: mode === 'automatic' ? 'automatic' : 'approval_required',
  pauseUntil: '',
  // Ответ про SMS из прежней анкеты кандидат видит и подтверждает сохранением.
  formAnswers: { ...(autoApply?.recalledSms === undefined ? {} : { sms: autoApply.recalledSms }), ...rules.formAnswers },
  consent: false,
});

function RulesSheet({ open, snapshot, view, outdated, startAtAnswers = false, onClose, onSaved, onFailed }: AutomationSheetProps) {
  const id = useId();
  const { settings } = snapshot;
  const [draft, setDraft] = useState(() => draftOf(snapshot, view.dayLimit));
  const roles = useRoleOptions(settings.rules.roles);
  const missing = missingConsents(view, draft.letter === 'automatic');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    const problem = validateAutomationDraft(draft, roles.length > 0, missing.length > 0);
    setError(problem);
    if (problem) return;
    setBusy(true);
    try {
      await saveAutomation(draft, snapshot, view);
      onSaved();
    } catch (reason: unknown) {
      setError(apiErrorMessage(reason, t('Не получилось сохранить. Повторите.')));
      onFailed();
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={sheetTitle()}
      footer={<SaveFooter busy={busy} onSave={() => void save()} onClose={onClose} />}
    >
      {outdated ? <RenewMandate onLeave={onClose} /> : null}
      {snapshot.autoApply?.needsWorkCountries ? <WorkCountriesLine onLeave={onClose} /> : null}
      <SheetFields
        id={id}
        draft={draft}
        setDraft={setDraft}
        roles={roles}
        platforms={platformChoice(snapshot)}
        canSendAtOnce={view.canSendAtOnce}
        hasForms={Boolean(snapshot.autoApply)}
        startAtAnswers={startAtAnswers}
      />
      {missing.length > 0 ? (
        <ConsentCheck id={id} draft={draft} setDraft={setDraft} missing={missing} />
      ) : null}
      {error ? <StatusLine state="err" text={error} /> : null}
    </Dialog>
  );
}

/** Лист «Настроить автоотклики» (A4e) и его вид на тарифе без автооткликов (A4f). */
export function AutomationSheet(props: AutomationSheetProps) {
  return props.view.needsPlan ? (
    <PlanSheet open={props.open} onClose={props.onClose} />
  ) : (
    <RulesSheet {...props} />
  );
}
