import { useCallback, useEffect, useRef, useState } from 'react';
import {
  EMPTY_BUILDER_RESUME,
  isBlankBuilderResume,
  type BuilderResume,
  type ResumeLanguage,
  type ResumeTemplate,
} from '../../../../shared/resumeBuilder/model';
import { resumeFormatFor, sampleBuilderResume } from '../../../../shared/resumeBuilder/samples';
import { siteHref } from '../siteHref';
import { pageSiteCode } from '../../../../shared/publicSiteChrome';
import { assessBuilderResume } from '../../../../shared/resumeBuilder/ats';
import { downloadResumeFile, fetchVacancyKeywords, type VacancyKeywords } from './resumeBuilderApi';
import { readBuilderState, writeBuilderState, type ExportFormat } from './resumeBuilderStorage';
import type { BuilderStepId } from './BuilderSteps';
import { usePendingProfileSave } from './usePendingProfileSave';
import { fillEmptyFields, hasOwnJobs } from './fillEmptyFields';
import { t } from '../../../../shared/i18n/t';

function keywordMessage(outcome: VacancyKeywords['outcome']): string | undefined {
  if (outcome === 'unsupported_link') {
    return t('По этой ссылке вакансию не открыть. Вставьте текст вакансии.');
  }
  if (outcome === 'not_in_pool') {
    return t('Этой вакансии нет в нашей базе. Вставьте текст вакансии.');
  }
  if (outcome === 'no_keywords') {
    return t(
      'В тексте не нашлось требований. Вставьте текст вакансии целиком, с разделом «Требования».',
    );
  }
  return undefined;
}

function message(reason: unknown, fallback: string): string {
  return reason instanceof Error && reason.message ? reason.message : fallback;
}

/** Язык файла задаёт страница: немецкая страница отдаёт немецкий файл. */
function pageResumeLanguage(): ResumeLanguage {
  const code = pageSiteCode();
  return code === 'pt-br' ? 'pt-BR' : code;
}

// One page model: the form, the preview, the ATS check and the files share this state.
// eslint-disable-next-line max-lines-per-function
export function useResumeBuilder(signedIn: boolean, onNavigate: (path: string) => void) {
  const [stored] = useState(() => readBuilderState());
  const [format] = useState(() => resumeFormatFor(pageResumeLanguage()));
  const [sample] = useState(() => sampleBuilderResume(pageResumeLanguage()));
  const startsFilled = Boolean(stored && !isBlankBuilderResume(stored.resume));
  const [editing, setEditing] = useState(startsFilled);
  // Заголовки и бумага — по языку страницы, набранный человеком текст остаётся как есть.
  const [resume, setResume] = useState<BuilderResume>(() =>
    startsFilled && stored ? { ...stored.resume, ...format } : sample,
  );
  const [template, setTemplate] = useState<ResumeTemplate>(stored?.template ?? 'strict');
  const [step, setStep] = useState<BuilderStepId>('contacts');
  const [vacancyInput, setVacancyInput] = useState('');
  const [keywords, setKeywords] = useState<VacancyKeywords>();
  const [keywordsBusy, setKeywordsBusy] = useState(false);
  const [notice, setNotice] = useState<string>();
  const [busy, setBusy] = useState<ExportFormat | 'upload'>();

  // Файл читается долго: сравниваем с тем, что набрано к концу чтения, а не к его началу.
  const latest = useRef({ resume, editing });
  latest.current = { resume, editing };

  useEffect(() => {
    if (editing) writeBuilderState({ resume, template });
  }, [editing, resume, template]);

  const startBlank = useCallback(() => {
    setResume({ ...EMPTY_BUILDER_RESUME, ...format });
    setEditing(true);
    setStep('contacts');
    setNotice(undefined);
  }, [format]);

  const uploadFile = useCallback(
    async (file: File) => {
      setBusy('upload');
      setNotice(undefined);
      try {
        // The PDF reader is heavy; it loads only when a visitor brings a file.
        const { readResumeFile } = await import('./resumeFromFile');
        const read = await readResumeFile(file);
        if (!read.usable && read.partial) {
          // Набранное не затирается: из файла берётся то, чего в черновике ещё нет.
          const { resume: typed, editing: started } = latest.current;
          const own = started && hasOwnJobs(typed);
          setResume(
            started
              ? { ...fillEmptyFields(typed, read.resume), ...format }
              : { ...read.resume, ...format },
          );
          setEditing(true);
          setStep(own ? 'contacts' : 'jobs');
          setNotice(
            own
              ? t('Места работы в файле разобрать не получилось, ваши оставили. Пустые поля заполнили из файла.')
              : t('Места работы прочитаны не полностью. Поправьте их на этом шаге, строки из файла на месте.'),
          );
          return;
        }
        if (!read.usable) {
          setNotice(
            t(
              'Опыт и учёбу в файле не нашли, ваш черновик на месте. Заполните шаги или загрузите другой файл.',
            ),
          );
          return;
        }
        setResume({ ...read.resume, ...format });
        setEditing(true);
        setStep('contacts');
        setNotice(
          t(
            'Резюме прочитано. Проверьте поля: где не хватает месяца и года, проверка на ATS подскажет.',
          ),
        );
      } catch (reason) {
        setNotice(
          message(reason, t('Файл не прочитался. Загрузите PDF или DOCX либо заполните шаги.')),
        );
      } finally {
        setBusy(undefined);
      }
    },
    [format],
  );

  const checkVacancy = useCallback(async () => {
    if (!vacancyInput.trim()) return;
    setKeywordsBusy(true);
    try {
      setKeywords(await fetchVacancyKeywords(vacancyInput));
    } catch (reason) {
      setKeywords(undefined);
      setNotice(message(reason, t('Проверка не удалась. Вставьте текст вакансии.')));
    } finally {
      setKeywordsBusy(false);
    }
  }, [vacancyInput]);

  const download = useCallback(
    async (format: ExportFormat) => {
      const source = editing ? resume : sample;
      if (!signedIn) {
        const saved = writeBuilderState({ resume: source, template, pendingExport: format });
        if (!saved) {
          setNotice(
            t(
              'Браузер не дал сохранить резюме перед регистрацией. Разрешите хранение данных сайта.',
            ),
          );
          return;
        }
        onNavigate(siteHref(`/signup?from=resume&export=${format}`));
        return;
      }
      setBusy(format);
      setNotice(undefined);
      try {
        await downloadResumeFile(source, template, format);
      } catch (reason) {
        setNotice(message(reason, t('Не удалось собрать файл. Попробуйте ещё раз.')));
      } finally {
        setBusy(undefined);
      }
    },
    [editing, onNavigate, resume, sample, signedIn, template],
  );

  const replace = usePendingProfileSave(signedIn, stored, download, setNotice);

  const keywordList = keywords && keywords.keywords.length ? keywords.keywords : undefined;
  return {
    editing,
    resume,
    setResume,
    template,
    setTemplate,
    step,
    setStep,
    startBlank,
    uploadFile,
    vacancyInput,
    setVacancyInput,
    checkVacancy,
    keywords,
    keywordsBusy,
    keywordsMessage: keywords ? keywordMessage(keywords.outcome) : undefined,
    ats: assessBuilderResume(resume, keywordList),
    notice,
    busy,
    download,
    replace,
  };
}

export type ResumeBuilderModel = ReturnType<typeof useResumeBuilder>;
