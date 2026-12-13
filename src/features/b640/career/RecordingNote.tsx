import { useEffect, useState } from 'react';

const clock = (seconds: number) =>
  `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

/** Секунды с момента, когда строка записи появилась на экране. */
function useElapsedSeconds(): number {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const startedAt = Date.now();
    const timer = window.setInterval(
      () => setSeconds(Math.floor((Date.now() - startedAt) / 1000)),
      500,
    );
    return () => window.clearInterval(timer);
  }, []);
  return seconds;
}

/** career-skills.html «Идёт запись»: сколько пишем, что происходит с речью и остановка. */
export function RecordingNote({ onStop }: { readonly onStop: () => void }) {
  const seconds = useElapsedSeconds();
  return (
    <div className="sk-rec">
      <p className="sk-rec-time">
        <span className="sk-rec-dot" aria-hidden="true" />
        <b className="num">Запись · {clock(seconds)}</b>
      </p>
      <p className="sk-rec-hint" role="status">
        Говорите, текст появится в поле
      </p>
      <button className="btn is-line sk-stop" type="button" onClick={onStop}>
        Остановить запись
      </button>
    </div>
  );
}
