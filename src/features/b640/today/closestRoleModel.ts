import { t } from '../../../../shared/i18n/t';
import { roleLabel } from '../career/roleLabel';
import type { ProposedRole } from '../../../../shared/roleProposals';
import { formatVacancyCount } from '../../career-map/careerWageFork';
import type { MoneyDisplay } from '../../../../shared/moneyDisplayFormat';
import { mapProposedRoleToCareerRole } from '../../career-map/roleHypothesisAdapter';

/** s03c: ближайшая роль — вилка по выборке и сколько её требований осталось подтвердить. */
export interface ClosestRoleFork {
  readonly title: string;
  /** «380–520 тыс. ₽»; `null` — зарплат в выборке мало. */
  readonly wage: string | null;
  /** «96 вакансий за 30 дней». */
  readonly line: string | null;
  /** Как посчитана вилка; `null` — вилки нет. */
  readonly tip: string | null;
  /** Частые требования роли, которые профиль ещё не подтверждает. */
  readonly factsLeft: number;
}

function wageSample(role: ProposedRole): number {
  const conf = role.confirmation;
  return conf.state === 'observed' ? (conf.wage?.sampleSize ?? 0) : 0;
}

function vacanciesWithWage(count: number): string {
  return t(
    '{count, plural, one {# вакансии} few {# вакансиям} many {# вакансиям} other {# вакансиям}}',
    { count },
  );
}

export function closestRoleFork(role: ProposedRole, money?: MoneyDisplay): ClosestRoleFork {
  const model = mapProposedRoleToCareerRole(
    role,
    {
      acceptedTitle: null,
      offersDismissed: [],
      checkedTitles: [],
      checkedSkills: {},
    },
    money,
  );
  const label = roleLabel(role.title, role.titleRu ? { [role.title]: role.titleRu } : {});
  const sample = wageSample(role);
  return {
    title: t('Ближе всего — роль «{label}»', { label }),
    wage: model.isWageCalculated ? model.wageDisplay : null,
    line:
      model.vacancyCount > 0
        ? t('{vacancies} за 30 дней', {
            vacancies: formatVacancyCount(model.vacancyCount),
          })
        : null,
    tip: model.isWageCalculated
      ? t('Вилка — по {sample} с указанной зарплатой за 30 дней. {label}.', {
          sample: vacanciesWithWage(sample),
          label,
        })
      : null,
    factsLeft: model.missingItems.length,
  };
}
