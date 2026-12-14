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
  const last: ReadingRow = { title: 'Кем вы можете работать', state: 'дальше', tone: 'is-wait' };
  if (places === 0) {
    return [
      { title: 'Места работы', state: 'идёт', tone: 'is-run' },
      { title: 'Навыки и образование', state: 'дальше', tone: 'is-wait' },
      last,
    ];
  }
  return [
    { title: 'Места работы', detail: `Нашли ${places}`, state: 'готово', tone: 'is-ok' },
    { title: 'Навыки и образование', detail: 'Читаем', state: 'идёт', tone: 'is-run' },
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
      text="Разбор идёт дольше обычного. Можно подождать или загрузить файл снова."
      action={
        <Button size="sm" onClick={onRestart}>
          Загрузить снова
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
      <h2 id="st-next-t">Читаем ваше резюме</h2>
      <p>
        <span className="st-wide">Можно уйти в любой раздел. </span>Итог появится здесь и в
        уведомлениях.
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
          Показать роли
        </Button>
        <Button variant="quiet" onClick={onFinish}>
          Пропустить
        </Button>
      </div>
    </section>
  );
}
