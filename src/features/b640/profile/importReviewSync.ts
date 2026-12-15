import { useEffect } from 'react';
import { getResumeStudio } from '../../resume/resumeApi';
import { PROFILE_CHANGED } from './profileChanged';
import { applyImportReview } from './resumeImportStore';

/**
 * B811: плашка «Резюме прочитано» берётся из состояния на сервере при входе и после каждой правки
 * профиля. Чтение общее с экранами профиля: лишнего запроса не будет.
 */
export function useImportReviewSync(): void {
  useEffect(() => {
    let active = true;
    const sync = () => {
      getResumeStudio().then(
        (view) => {
          if (active) applyImportReview(view.importReview);
        },
        // Плашка — подсказка: без ответа сервера она просто не показывается, экран работает.
        () => undefined,
      );
    };
    sync();
    window.addEventListener(PROFILE_CHANGED, sync);
    return () => {
      active = false;
      window.removeEventListener(PROFILE_CHANGED, sync);
    };
  }, []);
}
