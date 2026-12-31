import { t } from '../../../../shared/i18n/t';
import type { MouseEvent } from 'react';
import { Button } from '../kit';
import type { LetterFacts } from './useLetterFacts';

/** Внутри кавычек «» кавычки фразы становятся „“, точка в конце не нужна. */
const quoted = (phrase: string): string =>
  phrase.replace(/\.$/u, '').replace(/«/gu, '„').replace(/»/gu, '“');

/** Где в письме стоит фраза; пробелы и переносы могли отличаться, длинная фраза обрезана. */
export function phraseRange(text: string, phrase: string): readonly [number, number] | null {
  const words = phrase.replace(/…$/u, '').trim().split(/\s+/u);
  const pattern = words.map((word) => word.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')).join('\\s+');
  const found = pattern ? new RegExp(pattern, 'u').exec(text) : null;
  return found ? [found.index, found.index + found[0].length] : null;
}

const sectionOf = (event: MouseEvent<HTMLButtonElement>) => event.currentTarget.closest('section');

/** B1012: что в письме не подтверждает профиль. Одобрению не мешает. */
export function LetterFactsNote({ facts }: { readonly facts: LetterFacts }) {
  const { phrases, keep } = facts;
  if (phrases.length === 0) return null;
  const correct = (event: MouseEvent<HTMLButtonElement>) => {
    const field = sectionOf(event)?.querySelector('textarea');
    if (!field) return;
    field.focus();
    const range = phraseRange(field.value, phrases[0] ?? '');
    if (range) field.setSelectionRange(range[0], range[1]);
  };
  const leave = (event: MouseEvent<HTMLButtonElement>) => {
    // Кнопка исчезает: фокус переходит к одобрению.
    sectionOf(event)?.querySelector<HTMLElement>('.ap-own ~ :is(.ap-acts, .actions) .btn')?.focus();
    keep();
  };
  return (
    <div className="ap-own" role="status">
      <p>
        {phrases.length > 1
          ? t('В письме есть факты, которых нет в профиле:')
          : t('В письме есть факт, которого нет в профиле:')}
      </p>
      {phrases.map((phrase) => (
        <p className="ap-own-q" key={phrase}>
          {t('«{text}»', { text: quoted(phrase) })}
        </p>
      ))}
      <div className="ap-own-acts">
        <Button variant="quiet" onClick={correct}>
          {t('Исправить')}
        </Button>
        <Button variant="quiet" onClick={leave}>
          {t('Оставить как есть')}
        </Button>
      </div>
    </div>
  );
}
