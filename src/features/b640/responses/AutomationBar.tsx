import { t } from '../../../../shared/i18n/t';
import { useCallback, useId, useState } from 'react';
import {
  disableCandidateAutomation,
  enableCandidateAutomation,
  getCandidateAutomation,
  resumeCandidateAutomation,
  type CandidateAutomationSnapshot,
} from '../../automation/automationApi';
import { apiErrorMessage } from '../../coach/apiClient';
import { fetchTariffQuotas, type TariffQuotaSummary } from '../../tariffs/tariffQuotaApi';
import { Icon, StatusLine, useIsMobile, useToast } from '../kit';
import { AutoApplyNotice } from './AutoApplyNotice';
import { AutomationSheet } from './AutomationSheet';
import { mandateState, RenewMandate } from './RenewMandate';
import { isTermsOfferSeen, TermsOffer } from './TermsOffer';
import { useAsync } from './data/useAsync';
import { buildAutomationView, type AutomationView } from './model/automationView';

interface AutomationData {
  readonly snapshot: CandidateAutomationSnapshot;
  readonly quotas: TariffQuotaSummary | null;
  readonly outdated: boolean;
  readonly offersTerms: boolean;
}

async function loadAutomation(): Promise<AutomationData> {
  const [snapshot, quotas, mandate] = await Promise.all([
    getCandidateAutomation(),
    fetchTariffQuotas().catch(() => null),
    mandateState().catch(() => ({ outdated: false, lacksTerms: false })),
  ]);
  return { snapshot, quotas, outdated: mandate.outdated, offersTerms: mandate.lacksTerms && !isTermsOfferSeen() };
}

interface SwitchState {
  readonly busy: boolean;
  readonly error: string | null;
  readonly switchTo: (on: boolean) => void;
}

function useAutomationSwitch(
  snapshot: CandidateAutomationSnapshot | null,
  consentKeys: readonly string[],
  reload: () => void,
): SwitchState {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function apply(on: boolean) {
    if (!snapshot) return;
    setBusy(true);
    setError(null);
    try {
      if (!on) await disableCandidateAutomation();
      else if (snapshot.settings.enabled) await resumeCandidateAutomation();
      else await enableCandidateAutomation({ mode: snapshot.settings.mode, consentKeys });
      reload();
    } catch (reason: unknown) {
      setError(apiErrorMessage(reason, t('Не получилось переключить автоотклики.')));
    } finally {
      setBusy(false);
    }
  }

  return { busy, error, switchTo: (on) => void apply(on) };
}

interface BarRowProps {
  readonly id: string;
  readonly view: AutomationView;
  readonly toggle: SwitchState;
  readonly onSetup: () => void;
}

function BarRow({ id, view, toggle, onSetup }: BarRowProps) {
  const mobile = useIsMobile();
  return (
    <div className="ot-auto" role="group" aria-label={t('Автоотклики')}>
      {mobile ? <Icon name="bolt" className="ot-auto-i" /> : null}
      <label className="ot-auto-sw" htmlFor={`${id}-on`}>
        <input
          className="sw"
          id={`${id}-on`}
          type="checkbox"
          role="switch"
          checked={view.on}
          disabled={toggle.busy}
          onChange={(event) => {
            const on = event.currentTarget.checked;
            if (on && !view.consented) onSetup();
            else toggle.switchTo(on);
          }}
        />
        {t('Автоотклики')}
      </label>
      {view.on ? (
        <span className="ot-auto-n num">{t('{sent} сегодня из {limit}', { sent: view.sentToday, limit: view.dayLimit })}</span>
      ) : (
        <span className="ot-auto-n">{t('выключены')}</span>
      )}
      <button className="btn is-sm ot-auto-b" type="button" onClick={onSetup}>
        <Icon name="sliders" />
        <span className="ot-auto-bt">{t('Настроить')}</span>
      </button>
    </div>
  );
}

/** Загрузка строки: список рисуется вместе с ней и после не сдвигается. */
export function useAutomationLoad() {
  const load = useCallback(() => loadAutomation(), []);
  return useAsync(load, t('Автоотклики не загрузились.'));
}

/**
 * Строка «Автоотклики» над списком (O1): переключатель, счётчик дня и «Настроить».
 * Не загрузилась — строки нет, список работает без неё. Согласий ещё нет — включение открывает
 * лист настроек с отметкой согласия (B645).
 */
export function AutomationBar({ state, reload }: ReturnType<typeof useAutomationLoad>) {
  const id = useId();
  const toast = useToast();
  const [sheet, setSheet] = useState<'top' | 'answers' | null>(null);
  const snapshot = state.data?.snapshot ?? null;
  const view = snapshot ? buildAutomationView(snapshot, state.data?.quotas ?? null) : null;
  const toggle = useAutomationSwitch(snapshot, view?.consentKeys ?? [], reload);
  const outdated = Boolean(snapshot?.autoApply && state.data?.outdated);
  const saved = () => {
    setSheet(null);
    toast.show({ text: t('Настройки автооткликов сохранены') });
    reload();
  };
  if (!snapshot || !view?.visible) return null;

  return (
    <>
      <BarRow id={id} view={view} toggle={toggle} onSetup={() => setSheet('top')} />
      {toggle.error ? <StatusLine state="err" text={toggle.error} /> : null}
      {outdated && view.on ? (
        <RenewMandate className="ot-auto-note" />
      ) : (
        <AutoApplyNotice
          state={snapshot.autoApply}
          on={view.on}
          onSetup={() => setSheet('top')}
          onAnswer={() => setSheet('answers')}
          reload={reload}
        />
      )}
      {view.on && snapshot.autoApply && state.data?.offersTerms ? <TermsOffer onDone={reload} /> : null}
      {sheet ? (
        <AutomationSheet
          open
          snapshot={snapshot}
          view={view}
          outdated={outdated}
          startAtAnswers={sheet === 'answers'}
          onClose={() => setSheet(null)}
          onFailed={reload}
          onSaved={saved}
        />
      ) : null}
    </>
  );
}
