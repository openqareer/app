import { t } from '../../../../shared/i18n/t';
import { useCallback, useState } from 'react';
import { isStructuredRecordStatement } from '../../../../shared/profileRecord';
import { apiErrorMessage } from '../../coach/apiClient';
import { getCandidate } from '../../coach/candidateSnapshotApi';
import { changeMemory, type CandidateMemory } from '../../coach/coachApi';
import { PROFILE_CHANGED } from '../profile/profileChanged';
import { useAsync } from '../responses/data/useAsync';
import { Button, Icon } from '../kit';
import { readFactTranslations } from './factTranslationsApi';

interface LetterFactsProps {
  /** Факты, на которых построено письмо. */
  readonly ids: readonly string[];
  /** Язык письма: факты на другом языке показываются в переводе. */
  readonly language?: 'ru' | 'en';
  /** Пересобрать письмо после исправленного факта; `null` — письмо уже одобрено. */
  readonly onRebuild: (() => void) | null;
}

interface FactProps {
  readonly fact: CandidateMemory;
  /** Текст факта на языке письма. */
  readonly shown: string;
  /** `false` — не сохранилось: набранный текст остаётся на месте. */
  readonly onChange: (statement: string | null) => Promise<boolean>;
}

/** Правка факта на месте: новый текст сохраняется в профиле. */
function FactEditor({ initial, busy, onSave, onCancel }: {
  readonly initial: string;
  readonly busy: boolean;
  readonly onSave: (statement: string) => void;
  readonly onCancel: () => void;
}) {
  // Текст на момент открытия: без правки сохранять нечего, иначе перевод лёг бы поверх факта.
  const [start] = useState(initial);
  const [text, setText] = useState(start);
  return (
    <span className="ap-fact-t">
      <textarea
        aria-label={t('Исправленный факт')}
        value={text}
        rows={3}
        onChange={(event) => setText(event.currentTarget.value)}
      />
      <span className="ap-fact-acts">
        <Button size="sm" busy={busy} disabled={!text.trim()} onClick={() => (text.trim() === start.trim() ? onCancel() : onSave(text.trim()))}>
          {t('Сохранить')}
        </Button>
        <Button size="sm" variant="quiet" onClick={onCancel}>
          {t('Отмена')}
        </Button>
      </span>
    </span>
  );
}

function Fact({ fact, shown, onChange }: FactProps) {
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const save = async (statement: string | null) => {
    setBusy(true);
    const saved = await onChange(statement);
    setBusy(false);
    if (statement !== null) setEditing(!saved);
  };
  const confirmed = fact.confidence === 'candidate-confirmed';
  return (
    <li className={confirmed ? 'ap-fact is-ok' : 'ap-fact'}>
      <Icon name={confirmed ? 'checkc' : 'question'} />
      {editing ? (
        <FactEditor
          initial={shown}
          busy={busy}
          onCancel={() => setEditing(false)}
          onSave={(statement) => void save(statement)}
        />
      ) : (
        <span className="ap-fact-t">
          {shown}
          {confirmed ? (
            // Слово видно в карточке сайта компании (g06s); в ячейках его заменяет значок.
            <span className="ap-fact-ok">
              <Icon name="check" />
              {t('верно')}
            </span>
          ) : (
            <span className="ap-fact-acts">
              <Button size="sm" busy={busy} onClick={() => void save(null)}>
                {t('Верно')}
              </Button>
              <Button size="sm" variant="quiet" onClick={() => setEditing(true)}>
                {t('Исправить')}
              </Button>
            </span>
          )}
        </span>
      )}
    </li>
  );
}

function LoadFailed({ text, onRetry }: { readonly text: string; readonly onRetry: () => void }) {
  return (
    <section className="ap-grp" aria-label={t('Проверьте факты')}>
      <p className="ap-note" role="alert">
        {text}
      </p>
      <Button size="sm" icon="repeat" onClick={onRetry}>
        {t('Повторить')}
      </Button>
    </section>
  );
}

/** Сохраняет подтверждение или правку факта и перечитывает список. */
function useFactChange(reload: () => void) {
  const [error, setError] = useState<string | null>(null);
  const [corrected, setCorrected] = useState(false);
  const change = async (id: string, statement: string | null): Promise<boolean> => {
    setError(null);
    try {
      await changeMemory(
        id,
        statement === null ? { action: 'confirm' } : { action: 'correct', statement },
      );
      if (statement !== null) setCorrected(true);
      reload();
      // Резюме на этом же экране и плашка разбора зависят от принятых фактов (B845).
      window.dispatchEvent(new Event(PROFILE_CHANGED));
      return true;
    } catch (reason) {
      setError(apiErrorMessage(reason, t('Не получилось сохранить. Повторите.')));
      return false;
    }
  };
  return { error, corrected, change };
}

const NO_TRANSLATIONS: Readonly<Record<string, string>> = {};

/** Перевод не пришёл — факт виден как записан. */
function useTranslations(facts: readonly CandidateMemory[], language: 'ru' | 'en' | undefined) {
  const key = facts.map((fact) => `${fact.id}\n${fact.statement}`).join('\n');
  const load = useCallback(
    async (signal: AbortSignal) =>
      language && key
        ? readFactTranslations(facts.map((fact) => fact.id), language, signal).catch(() => NO_TRANSLATIONS)
        : NO_TRANSLATIONS,
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `facts` новый на каждый рендер, их меняет `key`.
    [key, language],
  );
  return useAsync(load, '').state.data ?? NO_TRANSLATIONS;
}

/** «Проверьте факты»: на чём построено письмо; непроверенное подтверждают или правят здесь же. */
export function LetterFacts({ ids, language, onRebuild }: LetterFactsProps) {
  const load = useCallback(() => getCandidate(), []);
  const { state, reload } = useAsync(load, t('Факты не загрузились.'));
  const { error, corrected, change } = useFactChange(reload);
  const memory = state.data?.memory ?? [];
  // B869: запись о месте работы — не утверждение, проверять в ней нечего.
  const facts = ids
    .flatMap((id) => memory.filter((item) => item.id === id))
    .filter((item) => !isStructuredRecordStatement(item.statement));
  const translations = useTranslations(facts, language);
  if (state.status === 'error' && ids.length > 0 && facts.length === 0) {
    return <LoadFailed text={state.error} onRetry={reload} />;
  }
  if (facts.length === 0) return null;
  return (
    <section className="ap-grp" aria-labelledby="ap-facts">
      <h2 id="ap-facts" className="ap-gh">
        {t('Проверьте факты')}
      </h2>
      <ul className="ap-list">
        {facts.map((fact) => (
          <Fact
            key={fact.id}
            fact={fact}
            shown={translations[fact.id] ?? fact.statement}
            onChange={(statement) => change(fact.id, statement)}
          />
        ))}
      </ul>
      {error ? (
        <p className="ap-note" role="alert">
          {error}
        </p>
      ) : null}
      {corrected && onRebuild ? (
        <Button size="sm" icon="repeat" onClick={onRebuild}>
          {t('Пересобрать письмо')}
        </Button>
      ) : null}
    </section>
  );
}
