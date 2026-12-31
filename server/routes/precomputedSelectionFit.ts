import { vacancyFitProfileStamp } from '../domain/vacancyFitProfileStamp';
import { readCampaign } from './campaignContext';
import type { RouteDeps } from './deps';
import { createSelectionFitSweep, selectionFitLimit, selectionStamp } from './fitSelectionSweep';
import { inBackground } from '../billing/gateBilling';
import { candidatePlan } from './helpers';
import { requestFitForVacancyIds } from './matchedVacancyFit';
import { finishMatchedVacanciesYielding } from './matchedVacancyRoutes';
import { autoApplyIsOn } from '../candidate/sqliteCandidateAutomationRepository';
import type { MatchedVacancyItem } from '../vacancies/multiSourceVacancyEngine';

/** Its own window: a precompute pass must not stop the sweep a list read started. */
const precomputeSweep = createSelectionFitSweep();
const skipText = () => undefined;

/**
 * 31.12: the pass runs about 11 times an hour, at night too, and paid for every new vacancy of a
 * candidate who was not there. Without auto-apply it queues nothing: opening «Вакансии» starts the
 * same sweep (`startFitWork`), the visible rows first.
 *
 * 02.11 (prod 4c43fb31): only a list read queued fits. #297 changed every fit input, the 447
 * queued jobs failed `profile_changed`, and with nobody on the list for hours no fit was claimed
 * while rows stayed «пересчитывается». The background precompute now queues the campaign's
 * selection the same way; `requestFitForVacancyIds` skips rows already counted or queued.
 */
export async function queuePrecomputedSelectionFit(
  deps: RouteDeps,
  candidateId: string,
  snapshot: readonly MatchedVacancyItem[],
): Promise<void> {
  // Auto-apply picks vacancies by the percent, so its selection is counted with nobody there.
  const database = deps.vacancyMechanics?.database;
  if (!database || !autoApplyIsOn(database, candidateId)) return;
  const campaign = readCampaign(deps.candidateStore, candidateId);
  const finished = await finishMatchedVacanciesYielding(
    snapshot,
    [...campaign.roles.value],
    campaign,
    deps.candidateStore,
    candidateId,
  );
  const ids = finished
    .slice(0, selectionFitLimit(await candidatePlan(deps, candidateId)))
    .map((item) => item.cluster.id);
  const stamp = vacancyFitProfileStamp(
    deps.candidateStore.getSnapshot(candidateId),
    deps.candidateStore.getCandidateWorkspace(candidateId),
  );
  // Фоновый проход живёт вне запроса: свой держатель аккаунта и одно свежее чтение на проход.
  return inBackground(deps, candidateId, () =>
    precomputeSweep(
      candidateId,
      ids,
      skipText,
      // 04.11: a new algorithm version turns every counted row into `refreshing`; the background pass
      // requeues at most the day's ceiling of them, and of rows whose finished job lost its result to new
      // requirements. Other counting rows and opened cards have no ceiling.
      (chunk, rank) =>
        requestFitForVacancyIds(
          deps,
          candidateId,
          chunk,
          rank,
          {},
          () => deps.vacancyMechanics?.takeFitRefreshSlot() ?? true,
        ),
      `${stamp}|${selectionStamp(ids)}`,
    ),
  );
}
