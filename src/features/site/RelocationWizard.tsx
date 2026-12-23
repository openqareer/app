import React, { useState } from 'react';
import {
  RELOCATION_ENGLISH,
  RELOCATION_FAMILY,
  RELOCATION_MAX_COUNTRIES,
  RELOCATION_PROFESSIONS,
  type RelocationAnswers,
  type RelocationEnglish,
  type RelocationFamily,
  type RelocationProfession,
} from '../../../shared/countryFit/relocationEstimate';
import { getCountryMobilityData } from '../../../shared/countryFit';
import { t } from '../../../shared/i18n/t';
import {
  citizenshipLabel,
  citizenshipOptions,
  destinationCountries,
  relocationLocale,
} from './relocationLanguage';
import { relocationCurrencies } from './relocationQuery';

export type RelocationDraft = Partial<Omit<RelocationAnswers, 'countries'>> & {
  readonly countries: readonly string[];
};

export const PROFESSION_LABELS: Readonly<Record<RelocationProfession, string>> = {
  get it() {
    return t('IT и разработка');
  },
  get finance() {
    return t('Финансы и бухгалтерия');
  },
  get engineering() {
    return t('Инженерия и производство');
  },
  get medicine() {
    return t('Медицина');
  },
  get sales() {
    return t('Продажи и маркетинг');
  },
  get other() {
    return t('Другая профессия');
  },
};
const ENGLISH_LABELS: Readonly<Record<RelocationEnglish, () => string>> = {
  none: () => t('Не знаю английский'),
  A2: () => t('A2 — базовый'),
  B1: () => t('B1 — средний'),
  B2: () => t('B2 — рабочий'),
  C1: () => t('C1 и выше'),
};
export const FAMILY_LABELS: Readonly<Record<RelocationFamily, string>> = {
  get alone() {
    return t('Один');
  },
  get partner() {
    return t('С партнёром');
  },
  get partner_kids() {
    return t('С партнёром и детьми');
  },
  get unknown() {
    return t('Пока не знаю');
  },
};
const experienceOptions = () =>
  [
    [1, t('До 2 лет')],
    [3, t('2–4 года')],
    [5, t('5–9 лет')],
    [10, t('10 лет и больше')],
  ] as const;

export const RELOCATION_STEPS = 6;

export function countryName(code: string): string {
  return getCountryMobilityData(code).name;
}

interface ChoiceProps {
  readonly pressed: boolean;
  readonly onClick: () => void;
  readonly children: React.ReactNode;
}

function Choice({ pressed, onClick, children }: ChoiceProps) {
  return (
    <button type="button" className="rl-choice" aria-pressed={pressed} onClick={onClick}>
      <span className="rl-mk" aria-hidden="true" />
      {children}
    </button>
  );
}

interface StepProps {
  readonly draft: RelocationDraft;
  readonly update: (patch: Partial<RelocationDraft>) => void;
}

function Choices<T extends string | number>({
  labelledBy,
  options,
  value,
  onPick,
}: {
  readonly labelledBy: string;
  readonly options: readonly (readonly [T, string])[];
  readonly value: T | undefined;
  readonly onPick: (value: T) => void;
}) {
  return (
    <div className="rl-choices" role="group" aria-labelledby={labelledBy}>
      {options.map(([key, label]) => (
        <Choice key={String(key)} pressed={value === key} onClick={() => onPick(key)}>
          {label}
        </Choice>
      ))}
    </div>
  );
}

function ExperienceStep({ draft, update }: StepProps) {
  return (
    <>
      <Choices
        labelledBy="rl-q"
        options={RELOCATION_PROFESSIONS.map((id) => [id, PROFESSION_LABELS[id]] as const)}
        value={draft.profession}
        onPick={(profession) => update({ profession })}
      />
      <span className="rl-sub" id="rl-q-exp">
        {t('Опыт в профессии')}
      </span>
      <Choices
        labelledBy="rl-q-exp"
        options={experienceOptions()}
        value={draft.experienceYears}
        onPick={(experienceYears) => update({ experienceYears })}
      />
      <span className="rl-sub" id="rl-q-deg">
        {t('Высшее образование')}
      </span>
      <Choices
        labelledBy="rl-q-deg"
        options={[
          ['yes', t('Есть диплом')],
          ['no', t('Нет диплома')],
        ]}
        value={draft.hasDegree === undefined ? undefined : draft.hasDegree ? 'yes' : 'no'}
        onPick={(value) => update({ hasDegree: value === 'yes' })}
      />
    </>
  );
}

function MoneyStep({ draft, update }: StepProps) {
  return (
    <div className="rl-money-in">
      <label className="rl-field">
        <span>{t('Сумма на руки в месяц')}</span>
        <input
          inputMode="numeric"
          autoComplete="off"
          value={draft.netMonthly ? String(draft.netMonthly) : ''}
          onChange={(event) => {
            const digits = event.target.value.replace(/\D/gu, '').slice(0, 9);
            update({ netMonthly: digits ? Number(digits) : undefined });
          }}
        />
      </label>
      <label className="rl-field">
        <span>{t('Валюта')}</span>
        <select
          value={draft.netCurrency ?? relocationLocale().currency}
          onChange={(event) => update({ netCurrency: event.target.value })}
        >
          {relocationCurrencies().map((currency) => (
            <option key={currency} value={currency}>
              {currency}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

function CountriesStep({ draft, update }: StepProps) {
  const full = draft.countries.length >= RELOCATION_MAX_COUNTRIES;
  const toggle = (code: string) => {
    if (draft.countries.includes(code)) {
      update({ countries: draft.countries.filter((item) => item !== code) });
    } else if (!full) {
      update({ countries: [...draft.countries, code] });
    }
  };
  return (
    <>
      <div className="rl-choices is-countries" role="group" aria-labelledby="rl-q">
        {destinationCountries(draft.citizenship).map((code) => (
          <Choice key={code} pressed={draft.countries.includes(code)} onClick={() => toggle(code)}>
            {countryName(code)}
          </Choice>
        ))}
      </div>
      <span className="rl-hint">
        {t('До {max} стран — по карточке на каждую.', { max: RELOCATION_MAX_COUNTRIES })}
      </span>
    </>
  );
}

const stepQuestions = () => [
  t('Какое у вас гражданство?'),
  t('Кем вы работаете?'),
  t('Какой у вас английский?'),
  t('Вы переезжаете один или с семьёй?'),
  t('Сколько вы хотите получать на руки?'),
  t('Какие страны рассматриваете?'),
];

function stepDone(step: number, draft: RelocationDraft): boolean {
  switch (step) {
    case 0:
      return Boolean(draft.citizenship);
    case 1:
      return (
        Boolean(draft.profession) &&
        draft.experienceYears !== undefined &&
        draft.hasDegree !== undefined
      );
    case 2:
      return Boolean(draft.english);
    case 3:
      return Boolean(draft.family);
    case 4:
      return Boolean(draft.netMonthly && draft.netMonthly > 0);
    default:
      return draft.countries.length > 0;
  }
}

function StepBody({ step, draft, update }: StepProps & { readonly step: number }) {
  switch (step) {
    case 0:
      return (
        <Choices
          labelledBy="rl-q"
          options={citizenshipOptions().map((code) => [code, citizenshipLabel(code)] as const)}
          value={draft.citizenship}
          onPick={(citizenship) => update({ citizenship })}
        />
      );
    case 1:
      return <ExperienceStep draft={draft} update={update} />;
    case 2:
      return (
        <Choices
          labelledBy="rl-q"
          options={RELOCATION_ENGLISH.map((id) => [id, ENGLISH_LABELS[id]()] as const)}
          value={draft.english}
          onPick={(english) => update({ english })}
        />
      );
    case 3:
      return (
        <Choices
          labelledBy="rl-q"
          options={RELOCATION_FAMILY.map((id) => [id, FAMILY_LABELS[id]] as const)}
          value={draft.family}
          onPick={(family) => update({ family })}
        />
      );
    case 4:
      return <MoneyStep draft={draft} update={update} />;
    default:
      return <CountriesStep draft={draft} update={update} />;
  }
}

function AnswerChips({ draft }: { readonly draft: RelocationDraft }) {
  const chips = [
    draft.citizenship && t('Гражданство: {value}', { value: citizenshipLabel(draft.citizenship) }),
    draft.profession && t('Профессия: {value}', { value: PROFESSION_LABELS[draft.profession] }),
    draft.english &&
      t('Английский: {value}', { value: draft.english === 'none' ? t('нет') : draft.english }),
    draft.family && FAMILY_LABELS[draft.family],
  ].filter((chip): chip is string => Boolean(chip));
  if (chips.length === 0) return null;
  return (
    <div className="rl-answers" aria-label={t('Ваши ответы')}>
      {chips.map((chip) => (
        <span className="ps-chip" key={chip}>
          {chip}
        </span>
      ))}
    </div>
  );
}

function completeAnswers(draft: RelocationDraft): RelocationAnswers | undefined {
  const { citizenship, profession, experienceYears, hasDegree, english, family, netMonthly } =
    draft;
  if (!citizenship || !profession || experienceYears === undefined || hasDegree === undefined)
    return undefined;
  if (!english || !family || !netMonthly || draft.countries.length === 0) return undefined;
  return {
    citizenship,
    profession,
    experienceYears,
    hasDegree,
    english,
    family,
    netMonthly,
    netCurrency: draft.netCurrency ?? relocationLocale().currency,
    countries: draft.countries,
  };
}

function WizardProgress({ step }: { readonly step: number }) {
  return (
    <>
      <div className="rl-wh">
        <span>{t('Вопрос {step} из {total}', { step: step + 1, total: RELOCATION_STEPS })}</span>
        <span>{t('около минуты')}</span>
      </div>
      <div className="rl-steps" aria-hidden="true">
        {Array.from({ length: RELOCATION_STEPS }, (_, index) => (
          <i key={index} className={index <= step ? 'is-on' : undefined} />
        ))}
      </div>
    </>
  );
}

interface RelocationWizardProps {
  readonly initial?: RelocationAnswers;
  readonly onComplete: (answers: RelocationAnswers) => void;
}

export function RelocationWizard({ initial, onComplete }: RelocationWizardProps) {
  const [draft, setDraft] = useState<RelocationDraft>(
    initial ?? { countries: [], netCurrency: relocationLocale().currency },
  );
  const [step, setStep] = useState(initial ? RELOCATION_STEPS - 1 : 0);
  // Выбранная страна пропадает, если человек вернулся и назвал её своим гражданством.
  const update = (patch: Partial<RelocationDraft>) =>
    setDraft((current) => {
      const next = { ...current, ...patch };
      const open: readonly string[] = destinationCountries(next.citizenship);
      return { ...next, countries: next.countries.filter((code) => open.includes(code)) };
    });
  const last = step === RELOCATION_STEPS - 1;
  const ready = stepDone(step, draft);
  const next = () => {
    if (!ready) return;
    if (!last) {
      setStep(step + 1);
      return;
    }
    const answers = completeAnswers(draft);
    if (answers) onComplete(answers);
  };
  return (
    <div className="rl-wiz" aria-labelledby="rl-q">
      <WizardProgress step={step} />
      <div className="rl-wb">
        <AnswerChips draft={draft} />
        <span className="rl-qn" id="rl-q">
          {stepQuestions()[step]}
        </span>
        <StepBody step={step} draft={draft} update={update} />
      </div>
      <div className="rl-wf">
        <button
          className="ps-btn is-ghost"
          type="button"
          disabled={step === 0}
          onClick={() => setStep(step - 1)}
        >
          {t('Назад')}
        </button>
        <button className="ps-btn is-primary" type="button" disabled={!ready} onClick={next}>
          {last ? t('Показать пути') : t('Дальше')}
        </button>
      </div>
    </div>
  );
}
