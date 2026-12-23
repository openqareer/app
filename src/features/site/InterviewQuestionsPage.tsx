import React from 'react';
import { interfaceLocale, t } from '../../../shared/i18n/t';
import { pageSiteCode } from '../../../shared/publicSiteChrome';
import { localizedPath } from '../../../shared/siteLanguages';
import { hasTranslation, siteHref } from './siteHref';
import { ToolCrumbs } from './ToolCrumbs';
import {
  INTERVIEW_EVIDENCE,
  INTERVIEW_HUB_PATH,
  INTERVIEW_OPEN_QUESTIONS,
  interviewEvidence,
  interviewProfessionPath,
  lockedInterviewQuestions,
  openInterviewQuestions,
  type InterviewProfession,
  type InterviewQuestion,
  type InterviewQuestionKind,
} from '../../../shared/interviewQuestions';

/** Каталог и замеры по нему русские: на других языках цифры рынка не показываются. */
const isSource = (): boolean => pageSiteCode() === 'ru';

export const interviewHubTitle = (): string =>
  t('Вопросы на собеседовании и ответы по профессиям · OpenQareer');
export const interviewHubDescription = (): string =>
  t(
    'Какие вопросы задают на собеседовании по вашей профессии и как на них отвечать. Разбор сильного ответа, тест без регистрации. Темы сверены с вакансиями.',
  );

/** Адрес раздела и профессии на языке страницы. */
export const interviewHubHref = (): string => localizedPath(INTERVIEW_HUB_PATH, pageSiteCode());
const professionHref = (slug: string): string =>
  localizedPath(interviewProfessionPath(slug), pageSiteCode());

const vacanciesLabel = (count: number): string =>
  t('{count, plural, one {# вакансия} few {# вакансии} many {# вакансий} other {# вакансии}}', {
    count,
  });
/** «требования 1 543 вакансий», «из 1 228 вакансий»: genitive after a governing word. */
const vacanciesOfLabel = (count: number): string =>
  t('{count, plural, one {# вакансии} few {# вакансий} many {# вакансий} other {# вакансий}}', {
    count,
  });
const questionsLabel = (count: number): string =>
  t('{count, plural, one {# вопрос} few {# вопроса} many {# вопросов} other {# вопроса}}', {
    count,
  });

function kindChip(kind: InterviewQuestionKind): string {
  const labels: Record<InterviewQuestionKind, () => string> = {
    professional: () => t('профессиональный'),
    experience: () => t('про опыт'),
    motivation: () => t('мотивация'),
    money: () => t('деньги'),
  };
  return labels[kind]();
}

/** One row of the hub: a profession with its live catalog count, when the catalog has it. */
export interface InterviewHubEntry {
  readonly profession: InterviewProfession;
  readonly vacancies: number;
  /** `/salaries/<slug>` is published; without it the address answers 404. */
  readonly hasSalaryPage?: boolean;
}

export function signupHref(role?: string): string {
  return siteHref(
    role ? `/signup?from=interview&role=${encodeURIComponent(role)}` : '/signup?from=interview',
  );
}

function formatDate(iso: string): string {
  const [year, month, day] = iso.split('-');
  return year && month && day ? `${day}.${month}.${year}` : iso;
}

const TITLE_LIMIT = 60;
const DESCRIPTION_LIMIT = 155;

/** The longest variant that fits the title limit; long professions drop the tail first. */
export function interviewProfessionTitle(profession: InterviewProfession): string {
  const base = t('Вопросы на собеседовании {genitive}', { genitive: profession.genitive });
  const variants = [
    `${t('{base} с ответами', { base })} · OpenQareer`,
    `${base} · OpenQareer`,
    base,
  ];
  return variants.find((row) => row.length <= TITLE_LIMIT) ?? base;
}

export function interviewProfessionDescription(profession: InterviewProfession): string {
  const evidence = isSource() ? interviewEvidence(profession.slug) : undefined;
  const base = t(
    'Какие вопросы задают на собеседовании {genitive} и как отвечать. {open} из {total} вопросов с разбором ответа открыты.',
    {
      genitive: profession.genitive,
      open: INTERVIEW_OPEN_QUESTIONS,
      total: profession.questions.length,
    },
  );
  const withEvidence = evidence
    ? `${base} ${t('Темы сверены с требованиями {vacancies}.', { vacancies: vacanciesOfLabel(evidence.described) })}`
    : base;
  return withEvidence.length <= DESCRIPTION_LIMIT ? withEvidence : base;
}

function Crumbs({ profession }: { profession?: InterviewProfession }) {
  return (
    <ToolCrumbs
      wrapped
      trail={
        profession
          ? [
              { label: t('Вопросы на собеседовании'), href: interviewHubHref() },
              { label: profession.label },
            ]
          : [{ label: t('Вопросы на собеседовании') }]
      }
    />
  );
}

function TrainerStrip({ role, title }: { role?: string; title: string }) {
  return (
    <section className="iq-strip" aria-label={t('Тренажёр собеседования')}>
      <div>
        <h2>{title}</h2>
        <p>
          {t(
            'Тренажёр задаёт вопросы из требований выбранной вакансии, разбирает ваш ответ и собирает истории по методу STAR из вашего опыта. Тренажёр — в Standard и выше.',
          )}
        </p>
      </div>
      <a className="ps-btn is-primary is-lg" href={signupHref(role)}>
        {t('Отрепетировать ответ')}
      </a>
    </section>
  );
}

function faqOrigin(): string {
  return isSource()
    ? t(
        'Вопросы составила редакция OpenQareer по темам, которые чаще всего встречаются в требованиях вакансий каталога за {days} дней: что работодатели просят, то и проверяют на собеседовании. У каждого вопроса указано, в скольких вакансиях встречается тема, у страницы — выборка и дата замера.',
        { days: INTERVIEW_EVIDENCE.windowDays },
      )
    : t(
        'Вопросы составила редакция OpenQareer по темам из требований вакансий: что работодатели просят, то и проверяют на собеседовании.',
      );
}

export function interviewHubFaq(): readonly { question: string; answer: string }[] {
  return [
    {
      question: t('Какие вопросы задают на собеседовании?'),
      answer: t(
        'Четыре типа. Профессиональные проверяют знания и инструменты из требований вакансий. Вопросы про опыт звучат как «Расскажите о случае, когда…». Вопросы о мотивации выясняют, почему вы уходите и почему идёте к этому работодателю. Вопросы про деньги касаются зарплатных ожиданий.',
      ),
    },
    {
      question: t('Как отвечать на вопросы на собеседовании?'),
      answer: t(
        'У каждого вопроса показано, что им проверяют, и как звучит сильный ответ; у части есть слабый ответ для сравнения. На вопросы про опыт отвечайте по методу STAR, то есть ситуация, задача, действие, результат.',
      ),
    },
    {
      question: t('Как подготовиться к собеседованию?'),
      answer: t(
        'Выберите профессию, прочитайте разборы вопросов и пройдите тест самопроверки из 5 вопросов. Для подготовки под конкретную вакансию есть тренажёр, он доступен в Standard и выше.',
      ),
    },
    {
      question: t('Откуда эти вопросы?'),
      answer: faqOrigin(),
    },
    {
      question: t('Нужна ли регистрация?'),
      answer: t(
        'Нет: первые {open} вопросов с разбором и тест самопроверки открыты. Регистрация нужна для остальных вопросов профессии; тренажёр под конкретную вакансию — в Standard и выше.',
        { open: INTERVIEW_OPEN_QUESTIONS },
      ),
    },
    ...(isSource()
      ? [
          {
            question: t('Для каких профессий есть вопросы?'),
            answer: t(
              'Для профессий, по которым в каталоге достаточно вакансий с полным текстом требований — от {min} описаний. Список растёт по мере вычитки новых профессий.',
              { min: INTERVIEW_EVIDENCE.minDescribed },
            ),
          },
        ]
      : []),
  ];
}

function HubHero() {
  const types: readonly [string, string][] = [
    [t('Профессиональные'), t('Знания и инструменты из требований вакансий')],
    [t('Про опыт'), t('«Расскажите о случае, когда…» — ответ по методу STAR')],
    [t('Мотивация'), t('Почему уходите и почему к нам')],
    [t('Деньги'), t('Ожидания по зарплате с опорой на рынок')],
  ];
  return (
    <header className="iq-hero iq-hero-split">
      <div>
        <p className="ps-label">{t('Собеседование · вопросы по профессиям')}</p>
        <h1>{t('Вопросы на собеседовании и ответы по профессиям')}</h1>
        <p className="ps-intro">
          {t(
            'Какие вопросы задают на собеседовании и как на них отвечать. Вопросы сверены с требованиями реальных вакансий. У каждого показано, что им проверяют и как звучит сильный ответ, а в конце есть тест на 5 вопросов. Выберите профессию, и вопросы откроются сразу, без регистрации.',
          )}
        </p>
      </div>
      <div className="iq-types">
        {types.map(([title, text]) => (
          <div key={title}>
            <b>{title}</b>
            <p>{text}</p>
          </div>
        ))}
      </div>
    </header>
  );
}

function lockedMax(entries: readonly InterviewHubEntry[]): number {
  return Math.max(0, ...entries.map((row) => lockedInterviewQuestions(row.profession).length));
}

const ARROW = (
  <svg className="iq-ic" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

function HubIntro({ entries }: { entries: readonly InterviewHubEntry[] }) {
  return (
    <p className="ps-soft">
      {lockedMax(entries)
        ? t(
            '{open} вопросов с разбором открыты сразу, ещё {locked} — после бесплатной регистрации.',
            {
              open: INTERVIEW_OPEN_QUESTIONS,
              locked: lockedMax(entries),
            },
          )
        : t('{open} вопросов с разбором открыты сразу.', { open: INTERVIEW_OPEN_QUESTIONS })}{' '}
      <a href={signupHref('trainer')}>{t('Отрепетировать ответы под вашу профессию')}</a>
      {t(' — тренажёр с ИИ в Standard.')}
    </p>
  );
}

function HubSearch() {
  return (
    <div className="iq-tools">
      <label className="iq-visually-hidden" htmlFor="iq-search">
        {t('Найти профессию')}
      </label>
      <input
        className="iq-input"
        id="iq-search"
        type="search"
        placeholder={t('Найти профессию, например «бухгалтер»')}
        data-iq-search=""
      />
      {isSource() ? (
        <span className="ps-soft iq-hide-m">Сколько сейчас вакансий по профессии</span>
      ) : null}
    </div>
  );
}

function HubProfessions({ entries }: { entries: readonly InterviewHubEntry[] }) {
  return (
    <section className="iq-section" aria-labelledby="iq-pick">
      <h2 id="iq-pick">{t('Выберите свою профессию')}</h2>
      <HubIntro entries={entries} />
      <HubSearch />
      <ul className="iq-professions" id="iq-list">
        {entries.map(({ profession, vacancies }) => (
          <li key={profession.slug}>
            <a href={professionHref(profession.slug)}>
              <b>{profession.label}</b>
              {isSource() && vacancies > 0 ? <span>{vacanciesLabel(vacancies)}</span> : null}
            </a>
          </li>
        ))}
      </ul>
      <p className="iq-empty" data-iq-empty="" hidden>
        {isSource()
          ? 'Такой профессии пока нет. Тренажёр задаст вопросы по требованиям любой вакансии.'
          : t('Тренажёр задаст вопросы по требованиям любой вакансии.')}
      </p>
      <MoreProfessions total={entries.length} />
      <div className="iq-actions">
        <a className="ps-btn is-primary" href={signupHref()}>
          {t('Открыть все вопросы с разбором — бесплатно')}
        </a>
      </div>
    </section>
  );
}

/** Phones fold the list after FOLD_PHONE professions, wider screens after FOLD_WIDE (mockup 04a). */
const FOLD_PHONE = 5;
const FOLD_WIDE = 12;

function MoreProfessions({ total }: { readonly total: number }) {
  if (total <= FOLD_PHONE) return null;
  return (
    <div className={total > FOLD_WIDE ? 'iq-more' : 'iq-more iq-only-m'}>
      <button
        className="ps-btn"
        type="button"
        aria-controls="iq-list"
        aria-expanded="false"
        data-iq-more=""
        data-iq-less={t('Свернуть')}
      >
        {t('Показать все профессии')}
      </button>
      <span className="ps-soft iq-hide-m">{t('Частые профессии из разных сфер')}</span>
    </div>
  );
}

export function InterviewHubPage({ entries }: { entries: readonly InterviewHubEntry[] }) {
  return (
    <main id="main" tabIndex={-1} className="ps-wrap ps-page iq-page">
      <Crumbs />
      <HubHero />
      <HubProfessions entries={entries} />
      <section className="iq-section" aria-labelledby="iq-faq">
        <p className="ps-label">{t('Вопросы')}</p>
        <h2 id="iq-faq">{t('Вопросы и ответы о собеседовании')}</h2>
        <div className="iq-faq">
          {interviewHubFaq().map((row, index) => (
            <details key={row.question} open={index === 0}>
              <summary>{row.question}</summary>
              <p>{row.answer}</p>
            </details>
          ))}
        </div>
      </section>
      <TrainerStrip title={t('Подготовка к собеседованию под вакансию')} />
    </main>
  );
}

function QuestionEvidence({
  question,
  profession,
}: {
  question: InterviewQuestion;
  profession: InterviewProfession;
}) {
  const evidence = isSource() ? interviewEvidence(profession.slug) : undefined;
  const matched = question.topic ? evidence?.topics[question.id] : undefined;
  if (!question.topic || !evidence || !matched) return null;
  return (
    <p className="iq-source">
      Тема «{question.topic.label}» — в {matched.toLocaleString('ru-RU')} из{' '}
      {vacanciesOfLabel(evidence.described)} с полным текстом
    </p>
  );
}

function SalaryLink({ slug, label }: Pick<InterviewProfession, 'slug' | 'label'>) {
  return (
    <>
      {' '}
      <a href={`/salaries/${slug}`}>Зарплаты: {label.toLowerCase()}</a>
    </>
  );
}

function OpenQuestion({
  question,
  profession,
  hasSalaryPage,
  first,
}: {
  question: InterviewQuestion;
  profession: InterviewProfession;
  hasSalaryPage: boolean;
  first: boolean;
}) {
  return (
    <details className="iq-q" open={first} data-kind={question.kind}>
      <summary>
        <b>{question.question}</b>
        <span className="ps-chip">{kindChip(question.kind)}</span>
      </summary>
      <div className="iq-body">
        <p className="iq-why">
          <b>{t('Что проверяют:')}</b> {question.checks}
        </p>
        <div className="iq-good">
          <small>{t('Сильный ответ')}</small>
          {question.strong}
          {question.kind === 'money' && hasSalaryPage ? <SalaryLink {...profession} /> : null}
        </div>
        {question.weak ? (
          <div className="iq-weak">
            <small>{t('Слабый ответ')}</small>
            {question.weak}
          </div>
        ) : null}
        <QuestionEvidence question={question} profession={profession} />
        <a className="iq-train" href={signupHref(profession.slug)}>
          {t('Отрепетировать ответ в тренажёре')} {ARROW}
        </a>
        {first ? (
          <p className="ps-soft iq-train-note">
            {t(
              'ИИ разберёт ваш ответ по тем же критериям, что и работодатель. Тренажёр — в Standard.',
            )}
          </p>
        ) : null}
      </div>
    </details>
  );
}

function KindFilters({
  questions,
  unlocked,
}: {
  questions: readonly InterviewQuestion[];
  unlocked: boolean;
}) {
  const of = (kinds: InterviewQuestionKind[]) =>
    questions.filter((row) => kinds.includes(row.kind)).length;
  const filters: [string, string, number][] = [
    ['all', unlocked ? t('Все') : t('Все открытые'), questions.length],
    ['professional', t('Профессиональные'), of(['professional'])],
    ['experience', t('Про опыт'), of(['experience'])],
    ['motivation money', t('Мотивация и деньги'), of(['motivation', 'money'])],
  ];
  return (
    <div className="iq-filters" role="group" aria-label={t('Тип вопросов')}>
      {filters
        .filter(([, , total]) => total > 0)
        .map(([kinds, label, total]) => (
          <button key={kinds} type="button" aria-pressed={kinds === 'all'} data-iq-filter={kinds}>
            {label} {total}
          </button>
        ))}
    </div>
  );
}

function LockedQuestions({ profession }: { profession: InterviewProfession }) {
  const locked = lockedInterviewQuestions(profession);
  if (!locked.length) return null;
  return (
    <>
      <ol
        className="iq-locked"
        start={INTERVIEW_OPEN_QUESTIONS + 1}
        aria-label={t('Вопросы после регистрации')}
      >
        {locked.map((row) => (
          <li key={row.id}>
            <svg className="iq-ic" viewBox="0 0 24 24" aria-hidden="true">
              <rect x="5" y="11" width="14" height="9" rx="2" />
              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
            </svg>
            <span>{row.question}</span>
            <span className="ps-soft">{t('после регистрации')}</span>
          </li>
        ))}
      </ol>
      <div className="iq-gate">
        <p>
          <b>
            {t('Ещё {questions} с разбором ответа', { questions: questionsLabel(locked.length) })}
          </b>{' '}
          {t(
            'открываются после бесплатной регистрации. Первые {open} — на этой странице целиком.',
            {
              open: INTERVIEW_OPEN_QUESTIONS,
            },
          )}
        </p>
        <a className="ps-btn is-primary is-lg" href={signupHref(profession.slug)}>
          {t('Открыть ещё {count} бесплатно', { count: locked.length })}
        </a>
      </div>
    </>
  );
}

/** Строки, которые дорисовывает `oq-interview-3.js`; `{…}` подставляет сам скрипт. */
function quizText() {
  return {
    step: t('[i] из [n]'),
    next: t('Дальше'),
    finish: t('Итог'),
    score: t('Верно [score] из [n]'),
    right: t('Верно.'),
    stronger: t('Сильнее вариант [k].'),
    locked: t(
      'Ещё [questions] с разбором — после бесплатной регистрации. Тренажёр с ИИ под конкретную вакансию — в Standard.',
    ),
    unlocked: t('Тренажёр с ИИ разберёт ваши ответы под конкретную вакансию — в Standard.'),
    openRest: t('Открыть остальные вопросы'),
    toTrainer: t('Перейти к тренажёру'),
  };
}

function Quiz({ profession, unlocked }: { profession: InterviewProfession; unlocked: boolean }) {
  const first = profession.quiz[0];
  if (!first) return null;
  const data = JSON.stringify({
    signup: signupHref(profession.slug),
    locked: unlocked ? 0 : lockedInterviewQuestions(profession).length,
    lockedLabel: questionsLabel(lockedInterviewQuestions(profession).length),
    items: profession.quiz,
    text: quizText(),
  }).replace(/</gu, '\\u003c');
  return (
    <aside className="iq-quiz" aria-labelledby="iq-quiz-h" data-iq-quiz="">
      <div className="iq-quiz-head">
        <span id="iq-quiz-h">{t('Проверьте себя · без регистрации')}</span>
        <span data-iq-step="">
          {quizText().step.replace('[i]', '1').replace('[n]', String(profession.quiz.length))}
        </span>
      </div>
      <div className="iq-bar">
        <i data-iq-bar="" />
      </div>
      <div className="iq-quiz-body" data-iq-box="" aria-live="polite">
        <b>{first.question}</b>
        {first.options.map((option, index) => (
          <button className="iq-opt" type="button" aria-pressed="false" data-k={index} key={option}>
            <span className="iq-mk" />
            <span>{option}</span>
          </button>
        ))}
        <p className="iq-expl" hidden />
      </div>
      <div className="iq-quiz-foot">
        <span className="ps-soft">{t('Ответы проверяются сразу')}</span>
        <button className="ps-btn" type="button" data-iq-next="" disabled>
          {t('Дальше')}
        </button>
      </div>
      <script
        type="application/json"
        data-iq-quiz-data=""
        dangerouslySetInnerHTML={{ __html: data }}
      />
    </aside>
  );
}

function HeroChips({
  profession,
  vacancies,
}: {
  profession: InterviewProfession;
  vacancies: number;
}) {
  const evidence = isSource() ? interviewEvidence(profession.slug) : undefined;
  return (
    <div className="iq-meta">
      {isSource() && vacancies > 0 ? (
        <span className="ps-chip">
          Сейчас в каталоге: {vacanciesLabel(vacancies)} за {INTERVIEW_EVIDENCE.windowDays} дней
        </span>
      ) : null}
      {evidence ? (
        <span className="ps-chip">
          С полным текстом: {evidence.described.toLocaleString(interfaceLocale())}
        </span>
      ) : null}
      {evidence ? (
        <span className="ps-chip">
          Требования замерены {formatDate(INTERVIEW_EVIDENCE.measuredAt)}
        </span>
      ) : null}
    </div>
  );
}

function ProfessionHero({
  profession,
  vacancies,
  open,
  unlocked,
}: {
  profession: InterviewProfession;
  vacancies: number;
  open: number;
  unlocked: boolean;
}) {
  const locked = lockedInterviewQuestions(profession).length;
  const evidence = isSource() ? interviewEvidence(profession.slug) : undefined;
  const lead = unlocked
    ? t('{open} вопросов с разбором ответа.', { open })
    : locked
      ? t(
          '{open} вопросов с разбором ответа открыты сразу, ещё {locked} после бесплатной регистрации.',
          {
            open,
            locked,
          },
        )
      : t('{open} вопросов с разбором ответа открыты сразу.', { open });
  return (
    <header className="iq-hero">
      <p className="ps-label">
        {t('Собеседование · {profession}', {
          // Строчными — только по-русски: в немецком название профессии пишется с прописной.
          profession: isSource() ? profession.label.toLowerCase() : profession.label,
        })}
      </p>
      <h1>
        {t('Вопросы на собеседовании {genitive} и ответы на них', {
          genitive: profession.genitive,
        })}
      </h1>
      <p className="ps-intro">
        {lead}{' '}
        {evidence
          ? `Темы вопросов чаще всего встречаются в требованиях ${vacanciesOfLabel(evidence.described)} ${profession.genitive} с полным текстом. К каждому вопросу показано, что проверяет работодатель, как звучит сильный ответ и в скольких вакансиях встречается тема.`
          : t('К каждому вопросу показано, что проверяет работодатель и как звучит сильный ответ.')}
      </p>
      <HeroChips profession={profession} vacancies={vacancies} />
    </header>
  );
}

function RelatedProfessions({ related }: { related: readonly InterviewHubEntry[] }) {
  if (!related.length) return null;
  return (
    <section className="iq-related" aria-labelledby="iq-related-h">
      <h2 id="iq-related-h">{t('Вопросы по другим профессиям')}</h2>
      <div>
        {related.map((row) => (
          <a key={row.profession.slug} href={professionHref(row.profession.slug)}>
            {row.profession.label}
            {isSource() && row.vacancies > 0 ? (
              <span>{row.vacancies.toLocaleString(interfaceLocale())}</span>
            ) : null}
          </a>
        ))}
        <a href={interviewHubHref()}>{t('Все профессии')}</a>
      </div>
    </section>
  );
}

function ProfessionLinks({
  profession,
  vacancies,
  hasSalaryPage,
  related,
}: {
  profession: InterviewProfession;
  vacancies: number;
  hasSalaryPage: boolean;
  related: readonly InterviewHubEntry[];
}) {
  return (
    <>
      <nav className="iq-links" aria-label={t('По этой профессии')}>
        {isSource() && vacancies > 0 ? (
          <a href="/vacancies">
            {vacanciesLabel(vacancies)} {profession.genitive} в каталоге {ARROW}
          </a>
        ) : null}
        {hasSalaryPage ? (
          <a href={`/salaries/${profession.slug}`}>
            Зарплаты {profession.genitive} по городам {ARROW}
          </a>
        ) : null}
        {hasTranslation('/tools/resume') ? (
          <a href={siteHref('/tools/resume')}>
            {t('Составить резюме онлайн с проверкой на ATS')} {ARROW}
          </a>
        ) : null}
        {isSource() ? null : (
          <a href={interviewHubHref()}>
            {t('Все профессии')} {ARROW}
          </a>
        )}
      </nav>
      <RelatedProfessions related={related} />
    </>
  );
}

interface InterviewProfessionPageProps {
  profession: InterviewProfession;
  vacancies: number;
  /** `/salaries/<slug>` is published. */
  hasSalaryPage?: boolean;
  related: readonly InterviewHubEntry[];
  /** Signed-in reader: every question is printed in full. */
  unlocked?: boolean;
}

export function InterviewProfessionPage({
  profession,
  vacancies,
  hasSalaryPage = false,
  related,
  unlocked = false,
}: InterviewProfessionPageProps) {
  const open = unlocked ? profession.questions : openInterviewQuestions(profession);
  return (
    <main id="main" tabIndex={-1} className="ps-wrap ps-page iq-page">
      <Crumbs profession={profession} />
      <ProfessionHero
        profession={profession}
        vacancies={vacancies}
        open={open.length}
        unlocked={unlocked}
      />
      <div className="iq-grid">
        <div>
          <KindFilters questions={open} unlocked={unlocked} />
          <div className="iq-list">
            {open.map((question, index) => (
              <OpenQuestion
                key={question.id}
                question={question}
                profession={profession}
                hasSalaryPage={hasSalaryPage}
                first={index === 0}
              />
            ))}
          </div>
          {unlocked ? null : <LockedQuestions profession={profession} />}
          <ProfessionLinks
            profession={profession}
            vacancies={vacancies}
            hasSalaryPage={hasSalaryPage}
            related={related}
          />
        </div>
        <Quiz profession={profession} unlocked={unlocked} />
      </div>
      <TrainerStrip role={profession.slug} title={t('Подготовка к собеседованию под вакансию')} />
    </main>
  );
}
