import { t } from '../../../../../shared/i18n/t';
/** Выбор резюме hh.ru на 390 (g06z): строка с итогом сверки и «Выбрать»; подтверждает подвал листа. */
import { Button } from '../../kit';
import { resumeFitLine } from '../model/phoneTexts';
import type { ResumeChoicesProps } from './HhResumeSheet';

export function PhoneChoices(props: ResumeChoicesProps) {
  const { resumes, review, selectedId, onSelect, optimize, onOptimize } = props;
  return (
    <ul className="ap-picks" aria-label={t('Резюме на hh.ru')}>
      {resumes.map((resume) => {
        const fit = review?.resumes.find((item) => item.resumeId === resume.id);
        const hidden = resume.visibility === 'hidden' ? t('скрыто') : null;
        const line = [resumeFitLine(fit) ?? resume.updatedLabel, hidden].filter(Boolean).join(' · ');
        const chosen = selectedId === resume.id;
        return (
          <li key={resume.id}>
            <div className="ap-pick-t">
              <b>{resume.title}</b>
              <span>{line}</span>
            </div>
            {review?.recommendedId === resume.id ? <span className="tag ok">{t('Рекомендуем')}</span> : null}
            {chosen ? (
              <span className="ap-picked" role="status">
                {t('Выбрано')}
              </span>
            ) : (
              <Button variant="quiet" onClick={() => onSelect(resume.id)}>
                {t('Выбрать')}
              </Button>
            )}
            {chosen && (fit?.editCount ?? 0) > 0 ? (
              <label className="hh2-opt">
                <input
                  type="checkbox"
                  checked={optimize}
                  onChange={(event) => onOptimize(event.target.checked)}
                />
                {t('Оптимизировать')}
              </label>
            ) : null}
          </li>
        );
      })}
    </ul>
  );
}
