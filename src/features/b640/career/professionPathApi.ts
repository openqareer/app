import { apiFetch, readData } from '../../coach/apiClient';
import { getCurrentRoleSkillAssessment } from '../../skills/roleSkillAssessmentApi';
import { convertAmount } from '../../../../shared/currencyRates';
import { incomeIn, type MoneyDisplay } from '../../../../shared/moneyDisplayFormat';
import { loadMoneyDisplay } from '../account/moneyDisplay';
import { getIncome, type ProfileIncome } from '../profile/profileExtrasApi';
import { loadRoles, type RolesData } from './careerApi';
import type { ProfessionForms, ProfessionRequirement } from './professionPathModel';

const PATH_API = '/api/v1/candidate/career/profession-path';

export type LowerIncomeAnswer = 'yes' | 'no' | 'depends';

export type ProfessionWage =
  | {
      readonly state: 'ready';
      readonly min: number;
      readonly max: number;
      readonly sampleSize: number;
      readonly observedAt: string;
    }
  | { readonly state: 'thin'; readonly sampleSize: number };

export type ProfessionPath =
  | { readonly state: 'no_target' }
  | {
      readonly state: 'source_unavailable';
      readonly target: string;
      readonly forms?: ProfessionForms | null;
    }
  | {
      readonly state: 'too_few';
      readonly target: string;
      readonly forms?: ProfessionForms | null;
      readonly sampleSize: number;
      readonly threshold: number;
    }
  | {
      readonly state: 'ready';
      readonly target: string;
      /** B669: падежные формы профессии из словаря; без них — общие тексты. */
      readonly forms?: ProfessionForms | null;
      readonly sampleSize: number;
      readonly observedAt: string;
      readonly requirements: readonly ProfessionRequirement[];
      readonly wage: ProfessionWage;
      readonly responses: { readonly sent: number; readonly invited: number };
      readonly lowerIncome: LowerIncomeAnswer | null;
    };

export interface ProfessionData {
  readonly path: ProfessionPath;
  /** Роли по профилю — из них выбирается промежуточная; сбой не мешает пути. */
  readonly roles: RolesData | null;
  /** Нынешний доход на руки в рублях (в них вилка); `null` — нет дохода или курса. */
  readonly currentIncome: number | null;
  /** B935: тот же доход для подписи «Сейчас» — в своей или выбранной валюте. */
  readonly currentIncomeText?: string;
  /** Валюта подборки и курсы: в них показывается вилка. */
  readonly money?: MoneyDisplay;
  /** B741: проверку навыков профессии можно начать; без неё шаг без кнопки. */
  readonly checkReady: boolean;
}

export async function getProfessionPath(signal?: AbortSignal): Promise<ProfessionPath> {
  return readData<ProfessionPath>(await apiFetch(PATH_API, { signal }));
}

export async function loadProfession(signal: AbortSignal): Promise<ProfessionData> {
  const [path, roles, income, money] = await Promise.all([
    getProfessionPath(signal),
    loadRoles(signal).catch(() => null),
    getIncome(signal).catch(() => null),
    loadMoneyDisplay(),
  ]);
  return {
    path,
    roles,
    money,
    ...currentIncomeOf(income, money),
    checkReady: await readCheckReady(path),
  };
}

function currentIncomeOf(
  income: ProfileIncome | null,
  money: MoneyDisplay,
): Pick<ProfessionData, 'currentIncome' | 'currentIncomeText'> {
  if (income?.current == null) return { currentIncome: null };
  const shown = incomeIn(income.current, income.currentCurrency ?? 'RUB', money);
  return {
    currentIncome:
      convertAmount(income.current, income.currentCurrency ?? 'RUB', 'RUB', money.rates) ?? null,
    currentIncomeText: shown,
  };
}

async function readCheckReady(path: ProfessionPath): Promise<boolean> {
  if (path.state !== 'ready') return false;
  const current = await getCurrentRoleSkillAssessment(path.target).catch(() => null);
  return current?.state === 'ready';
}

export async function saveLowerIncome(answer: LowerIncomeAnswer): Promise<LowerIncomeAnswer> {
  const response = await apiFetch(`${PATH_API}/lower-income`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answer }),
  });
  return (await readData<{ lowerIncome: LowerIncomeAnswer }>(response)).lowerIncome;
}
