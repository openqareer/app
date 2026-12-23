import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, FileText } from '@phosphor-icons/react';
import { PublicFooter, PublicHeader } from '../PublicSiteChrome';
import { SiteLink } from '../SiteLink';
import { ResumeEditor } from './ResumeEditor';
import { VacancyBox } from './VacancyBox';
import { resumeBuilderFaq, resumeBuilderTitle, resumeGuide } from './resumeBuilderContent';
import { t } from '../../../../shared/i18n/t';
import { hasTranslation, siteHref } from '../siteHref';
import { pageSiteCode } from '../../../../shared/publicSiteChrome';
import { useResumeBuilder, type ResumeBuilderModel } from './useResumeBuilder';
import { ToolCrumbs } from '../ToolCrumbs';

interface ResumeBuilderPageProps {
  readonly onNavigate: (path: string) => void;
  readonly signedIn?: boolean;
  readonly isAdmin?: boolean;
}

// One block of markup; splitting it would scatter a single layout.
// eslint-disable-next-line max-lines-per-function
function Hero({ model }: { readonly model: ResumeBuilderModel }) {
  const fileInput = useRef<HTMLInputElement>(null);
  const scrollToBuilder = () =>
    document.getElementById('builder')?.scrollIntoView?.({ behavior: 'smooth' });
  return (
    <div>
      <span className="ps-label eyebrow">{t('Конструктор резюме · 3 шаблона')}</span>
      <h1>{t('Конструктор резюме онлайн с образцом и проверкой на ATS')}</h1>
      <p className="lead">
        {t(
          'Составьте резюме онлайн по образцу прямо на этой странице. К каждому полю есть подсказка, как записать результат цифрой. Готовое резюме скачайте в PDF или DOCX.',
        )}
      </p>
      <div className="src-row">
        <button
          type="button"
          className="ps-btn is-primary is-lg"
          onClick={() => {
            if (!model.editing) model.startBlank();
            scrollToBuilder();
          }}
        >
          {t('Создать резюме')}
        </button>
        <button
          type="button"
          className="ps-btn is-lg"
          disabled={model.busy === 'upload'}
          onClick={() => fileInput.current?.click()}
        >
          <FileText className="ic" aria-hidden="true" />
          {model.busy === 'upload' ? t('Читаем файл…') : t('Загрузить готовое')}
        </button>
        <input
          ref={fileInput}
          type="file"
          hidden
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = '';
            if (file) void model.uploadFile(file).then(scrollToBuilder);
          }}
        />
      </div>
      <ol className="how3">
        <li>
          <span className="n">1</span>
          <span>
            <b>{t('Шаг за шагом.')}</b>{' '}
            {t(
              'Должность, результаты, опыт, образование, навыки — с примерами сильных формулировок.',
            )}
          </span>
        </li>
        <li>
          <span className="n">2</span>
          <span>
            <b>{t('Проверка на ATS сразу.')}</b>{' '}
            {t(
              'Структура, даты и формат проверяются по ходу; вставьте ссылку или текст вакансии — проверим и ключевые слова.',
            )}
          </span>
        </li>
        <li>
          <span className="n">3</span>
          <span>
            <b>{t('PDF и DOCX.')}</b>{' '}
            {t(
              'Скачать можно после регистрации: резюме сохранится в профиле, и его не придётся заполнять заново.',
            )}
          </span>
        </li>
      </ol>
    </div>
  );
}

const chipText = (status: 'ok' | 'fix' | 'needs_vacancy'): string =>
  ({ ok: t('в порядке'), fix: t('поправить'), needs_vacancy: t('нужна вакансия') })[status];

function ChecksSection({ model }: { readonly model: ResumeBuilderModel }) {
  return (
    <section className="ps-section" aria-labelledby="rb-checks">
      <div className="ps-wrap">
        <div className="ps-sh">
          <div>
            <p className="ps-label">{t('Что видит система')}</p>
            <h2 id="rb-checks">{t('Проверка резюме на ATS')}</h2>
          </div>
          <p className="rb-hide-m">
            {t(
              'Компании принимают отклики через ATS: система разбирает резюме и ищет слова из вакансии. Структуру, даты и формат проверяем сразу, ключевые слова — по вакансии: вставьте ссылку или текст.',
            )}
          </p>
        </div>
        {/* Sideways on a phone: the row itself takes focus so the keyboard can scroll it. */}
        {/* eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex */}
        <div className="checks" tabIndex={0} aria-label={t('Проверки, листаются вбок')}>
          {model.ats.checks.map((check) => (
            <div className="chk" key={check.id}>
              <div className="top">
                <h3>{check.title}</h3>
                <span className={check.status === 'ok' ? 'ps-chip is-ok' : 'ps-chip'}>
                  {check.id === 'format' && check.status === 'ok'
                    ? t('одна колонка')
                    : chipText(check.status)}
                </span>
              </div>
              <p>{check.detail}</p>
            </div>
          ))}
        </div>
        <VacancyBox model={model} />
      </div>
    </section>
  );
}

const GUIDE_FOLD = 2;

/** Банк вопросов пока только русский (B920): на других языках ссылок на него нет. */
const hasInterviewBank = (): boolean => pageSiteCode() === 'ru';

// One block of markup; splitting it would scatter a single layout.
// eslint-disable-next-line max-lines-per-function
function GuideSection({ onNavigate }: { readonly onNavigate: (path: string) => void }) {
  const [open, setOpen] = useState(false);
  const guide = resumeGuide();
  const steps = open ? guide : guide.slice(0, GUIDE_FOLD);
  return (
    <section className="ps-section" aria-labelledby="how-to-write-a-resume">
      <div className="ps-wrap guide">
        <div>
          <div className="ps-sh">
            <div>
              <p className="ps-label">{t('Гайд')}</p>
              <h2 id="how-to-write-a-resume">{t('Как составить резюме на работу')}</h2>
            </div>
          </div>
          <ol>
            {steps.map((item) => (
              <li key={item.title}>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
                {item.example ? (
                  <div className="bad-good">
                    <div className="b">
                      <small>{t('Слабо')}</small>
                      {item.example[0]}
                    </div>
                    <div className="g">
                      <small>{t('Сильно')}</small>
                      {item.example[1]}
                    </div>
                  </div>
                ) : null}
              </li>
            ))}
          </ol>
          <button
            type="button"
            className="ps-btn rb-fold"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open
              ? t('Свернуть')
              : t('Ещё {count, plural, one {# шаг} few {# шага} many {# шагов} other {# шага}}', {
                  count: guide.length - GUIDE_FOLD,
                })}
          </button>
        </div>
        <aside className="aside" aria-label={t('Собрать резюме')}>
          <b className="aside-title">{t('Соберём резюме по вашим фактам')}</b>
          <p>
            {t(
              'В кабинете помощник задаст вопросы о ваших результатах, соберёт резюме и покажет вакансии, где оно подходит.',
            )}
          </p>
          <ul>
            {[
              t('Резюме из всех ваших фактов'),
              t('Версия под каждую вакансию на Standard и выше'),
              t('PDF и DOCX'),
            ].map((text) => (
              <li key={text}>
                <Check className="ic" aria-hidden="true" />
                {text}
              </li>
            ))}
          </ul>
          <SiteLink
            to={siteHref('/signup?from=resume')}
            className="ps-btn is-primary is-lg"
            onNavigate={onNavigate}
          >
            {t('Собрать резюме в кабинете')}
          </SiteLink>
        </aside>
      </div>
    </section>
  );
}

function FaqLinks() {
  return (
    <p className="rb-links">
      {hasInterviewBank() ? (
        <a className="link" href="/tools/interview-questions">
          {t('Вопросы на собеседовании по профессиям')} <ArrowRight aria-hidden="true" />
        </a>
      ) : null}
      <a className="link" href={siteHref('/faq#resume')}>
        {t('Все вопросы о резюме')} <ArrowRight aria-hidden="true" />
      </a>
    </p>
  );
}

function FaqSection() {
  const faq = resumeBuilderFaq();
  const half = Math.ceil(faq.length / 3);
  const columns = [faq.slice(0, half), faq.slice(half)];
  return (
    <section
      className="ps-section"
      aria-labelledby="rb-faq"
      itemScope
      itemType="https://schema.org/FAQPage"
    >
      <div className="ps-wrap">
        <div className="ps-sh">
          <div>
            <p className="ps-label">{t('Вопросы')}</p>
            <h2 id="rb-faq">{t('Вопросы о конструкторе резюме')}</h2>
          </div>
          <FaqLinks />
        </div>
        <div className="ps-faq">
          {columns.map((column, index) => (
            <div key={index}>
              {column.map(([question, answer]) => (
                <details
                  key={question}
                  itemScope
                  itemProp="mainEntity"
                  itemType="https://schema.org/Question"
                >
                  <summary itemProp="name">{question}</summary>
                  <div itemScope itemProp="acceptedAnswer" itemType="https://schema.org/Answer">
                    <p itemProp="text">{answer}</p>
                  </div>
                </details>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/** Каталог вакансий есть только по-русски; на языке вместо него калькулятор или тарифы. */
function NextStep() {
  if (hasTranslation('/vacancies')) {
    return (
      <a className="link" href={siteHref('/vacancies')}>
        {t('Вакансии, где подойдёт это резюме')} <ArrowRight aria-hidden="true" />
      </a>
    );
  }
  const calculator = hasTranslation('/tools/salary-calculator');
  return (
    <a className="link" href={siteHref(calculator ? '/tools/salary-calculator' : '/tariffs')}>
      {calculator ? t('Калькулятор зарплаты на руки') : t('Тарифы')}{' '}
      <ArrowRight aria-hidden="true" />
    </a>
  );
}

function FinalSection({ onNavigate }: { readonly onNavigate: (path: string) => void }) {
  return (
    <section className="ps-section rb-final">
      <div className="ps-wrap rb-final-row">
        <div>
          <h2>{t('Обновите резюме за один сеанс')}</h2>
          <p>{t('И сразу список вакансий, на которые с ним можно откликнуться.')}</p>
        </div>
        <SiteLink
          to={siteHref('/signup?from=resume')}
          className="ps-btn is-primary is-lg"
          onNavigate={onNavigate}
        >
          {t('Загрузить резюме')}
        </SiteLink>
      </div>
    </section>
  );
}

const BuilderReplaceDialog = lazy(() => import('./BuilderReplaceDialog'));

/** B567: the public resume builder at /tools/resume. */
// One block of markup; splitting it would scatter a single layout.
// eslint-disable-next-line max-lines-per-function
export function ResumeBuilderPage({
  onNavigate,
  signedIn = false,
  isAdmin = false,
}: ResumeBuilderPageProps) {
  const model = useResumeBuilder(signedIn, onNavigate);
  useEffect(() => {
    document.title = resumeBuilderTitle();
  }, []);
  return (
    <div className="ps rbp">
      <a className="ps-skip" href="#main">
        {t('К содержимому')}
      </a>
      <PublicHeader
        onNavigate={onNavigate}
        onLanding={false}
        signedIn={signedIn}
        isAdmin={isAdmin}
        current="tools"
      />
      <main id="main">
        <ToolCrumbs trail={[{ label: t('Конструктор резюме') }]} />
        <section className="phero">
          <div className="ps-wrap rb">
            <Hero model={model} />
            <ResumeEditor model={model} />
          </div>
        </section>
        <ChecksSection model={model} />
        <GuideSection onNavigate={onNavigate} />
        <FaqSection />
        <section className="ps-section rb-next" aria-labelledby="rb-next">
          <div className="ps-wrap">
            <h2 id="rb-next">{t('Дальше')}</h2>
            <div className="rb-links">
              <NextStep />
              {hasInterviewBank() ? (
                <a className="link" href="/tools/interview-questions">
                  {t('Вопросы на собеседовании по вашей профессии')}{' '}
                  <ArrowRight aria-hidden="true" />
                </a>
              ) : null}
              <a className="link" href={siteHref('/faq#resume')}>
                {t('Все вопросы о резюме')} <ArrowRight aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>
        <FinalSection onNavigate={onNavigate} />
      </main>
      <PublicFooter onNavigate={onNavigate} onLanding={false} signedIn={signedIn} planBar />
      {model.replace ? (
        <Suspense fallback={null}>
          <BuilderReplaceDialog replace={model.replace} />
        </Suspense>
      ) : null}
    </div>
  );
}
