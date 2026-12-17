import { t } from '../../../../shared/i18n/t';
import { useEffect, useState } from 'react';
import type { ResumeDraft } from '../../resume/resumeTypes';
import { Button, Icon, StatusLine } from '../kit';
import { CityQuestion } from './StartCity';

interface ReadingRow {
  readonly title: string;
  readonly detail?: string;
  readonly state: string;
  readonly tone: 'is-ok' | 'is-run' | 'is-wait';
}

/** Пока черновика нет, читаются места работы; с ним они готовы и идут навыки. */
function readingRows(draft: ResumeDraft | undefined): readonly ReadingRow[] {
  const places = draft?.experience.length ?? 0;
  const last: ReadingRow = {
    title: t('Кем вы можете работать'),
    state: t('дальше'),
    tone: 'is-wait',
  };
  if (places === 0) {
    return [
      { title: t('Места работы'), state: t('идёт'), tone: 'is-run' },
      { title: t('Навыки и образование'), state: t('дальше'), tone: 'is-wait' },
      last,
    ];
  }
  return [
    {
      title: t('Места работы'),
      detail: t('Нашли {places}', { places }),
      state: t('готово'),
      tone: 'is-ok',
    },
    { title: t('Навыки и образование'), detail: t('Читаем'), state: t('идёт'), tone: 'is-run' },
    last,
  ];
}

/** Макет o03 «Читаем ваше резюме». */
/** Дольше этого разбор считается долгим: кандидату предлагают загрузить файл снова. */
const SLOW_MS = 60_000;

function SlowNote({ onRestart }: { readonly onRestart: () => void }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(timer);
  }, []);
  if (!slow) return null;
  return (
    <StatusLine
      state="wait"
      text={t('Разбор идёт дольше обычного. Можно подождать или загрузить файл снова.')}
      action={
        <Button size="sm" onClick={onRestart}>
          {t('Загрузить снова')}
        </Button>
      }
    />
  );
}

export function ReadingStep({
  draft,
  onFinish,
  onRestart,
}: {
  readonly draft?: ResumeDraft;
  readonly onFinish: () => void;
  readonly onRestart: () => void;
}) {
  const noCity = draft && !draft.candidate.contact?.location?.trim();
  return (
    <section className="st-card st-next" aria-labelledby="st-next-t" aria-live="polite">
      <h2 id="st-next-t">{t('Читаем ваше резюме')}</h2>
      <p>
        <span className="st-wide">{t('Можно уйти в любой раздел.')} </span>
{t('Итог появится здесь и в уведомлениях.')}
      </p>
      <ol className="st-steps">
        {readingRows(draft).map((row) => (
          <li className={row.tone} key={row.title}>
            <span className="st-dot">{row.tone === 'is-ok' ? <Icon name="check" /> : null}</span>
            <div>
              <div className="st-step-t">{row.title}</div>
              {row.detail ? <div className="st-step-d">{row.detail}</div> : null}
            </div>
            <span className="st-step-s">{row.state}</span>
          </li>
        ))}
      </ol>
      {noCity ? <CityQuestion /> : null}
      <SlowNote onRestart={onRestart} />
      <div className="st-act">
        <Button variant="primary" disabled>
          {t('Показать роли')}
        </Button>
        <Button variant="quiet" onClick={onFinish}>
          {t('Пропустить')}
        </Button>
      </div>
    </section>
  );
}
