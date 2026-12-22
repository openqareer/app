import React from 'react';
import type { ResumeBuilderModel } from './useResumeBuilder';
import { t } from '../../../../shared/i18n/t';

/** B567: link or text of a vacancy; links are looked up in the pool, never fetched blindly. */
export function VacancyBox({ model }: { readonly model: ResumeBuilderModel }) {
  return (
    <form
      className="vac"
      id="vac"
      aria-label={t('Проверка по вакансии')}
      onSubmit={(event) => {
        event.preventDefault();
        void model.checkVacancy();
      }}
    >
      <label htmlFor="rb-vacancy">{t('Ссылка на вакансию или её текст')}</label>
      <div className="vac-row">
        <textarea
          id="rb-vacancy"
          rows={1}
          value={model.vacancyInput}
          placeholder={t('https://hh.ru/vacancy/… или текст вакансии')}
          onChange={(event) => model.setVacancyInput(event.target.value)}
        />
        <button
          type="submit"
          className="ps-btn is-primary"
          disabled={model.keywordsBusy || !model.vacancyInput.trim()}
        >
          {model.keywordsBusy ? t('Проверяем…') : t('Проверить ключевые слова')}
        </button>
      </div>
      {model.keywords?.vacancy ? (
        <p role="status">
          {t('Вакансия из каталога: {title}', { title: model.keywords.vacancy.title })}
          {model.keywords.vacancy.company ? `, ${model.keywords.vacancy.company}` : ''}
        </p>
      ) : null}
      <p className="small">
        {t(
          'Ссылки с hh.ru и LinkedIn ищем в каталоге OpenQareer. Если вакансии там нет — вставьте её текст.',
        )}
      </p>
      {model.keywordsMessage ? <p role="status">{model.keywordsMessage}</p> : null}
    </form>
  );
}
