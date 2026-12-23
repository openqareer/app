import { t } from '../../../../shared/i18n/t';
import type { ReactNode } from 'react';
import type { FootprintRiskItem } from '../../../../shared/footprintRisk';
import { Icon, Link } from '../kit';
import { buildNodePath } from '../routes';
import { levelTag } from './footprintModel';
import { removalDock } from './removalModel';
import './finding-wide.css';

const STEPS = [
  t('Отправьте письмо сайту'),
  t('Отметьте здесь, что письмо ушло'),
  t('Через 30 дней проверьте здесь, исчезла ли страница'),
];

export interface FindingCardsProps {
  readonly item: FootprintRiskItem;
  /** «Находка 1 из 5». */
  readonly position: string;
  readonly facts: ReactNode;
  readonly quiet: ReactNode;
  readonly letter: string;
  readonly external: ReactNode;
  readonly dock: ReactNode;
  readonly next: FootprintRiskItem | undefined;
  readonly nextPosition: string;
  readonly mobile: boolean;
  readonly onCopy: () => void;
}

function CopyButton({ onCopy, large }: { readonly onCopy: () => void; readonly large?: boolean }) {
  return (
    <button
      className={large ? 'btn is-primary is-lg' : 'btn is-primary'}
      type="button"
      aria-controls="fp-letter"
      onClick={onCopy}
    >
      <Icon name="copy" />
      {t('Скопировать письмо')}
    </button>
  );
}

function FindingHead({ item, position, facts, quiet }: FindingCardsProps) {
  return (
    <section className="lead" aria-labelledby="pf-t">
      <p className="fp-m-top">
        <span className="lead-sub">{position}</span>
        {item.levelLabel ? <span className={levelTag(item.level)}>{item.levelLabel}</span> : null}
      </p>
      <h2 className="lead-title is-long" id="pf-t">
        {item.title}
      </h2>
      {facts}
      <div className="fp-head-acts">
        {item.url ? (
          <a
            className="fp-m-open btn is-quiet"
            href={item.url}
            rel="noopener noreferrer"
            target="_blank"
          >
            <Icon name="out" />
            {t('Открыть страницу')}
          </a>
        ) : null}
        {quiet}
      </div>
    </section>
  );
}

function LetterCard({ letter, external, mobile, onCopy }: FindingCardsProps) {
  return (
    <section className="mod" aria-labelledby="fp-m-letter">
      <h2 className="mod-title" id="fp-m-letter">
        {t('Письмо сайту об удалении')}
      </h2>
      <p className="fp-m-note">{t('Отправьте его со своей почты.')}</p>
      <blockquote className="fp-letter" id="fp-letter">
        {letter.split('\n\n').map((part) => (
          <p key={part}>{part}</p>
        ))}
      </blockquote>
      {mobile ? null : (
        <div className="fp-copy-row">
          <CopyButton onCopy={onCopy} large />
        </div>
      )}
      <h3 className="fp-m-more">{t('Другие способы')}</h3>
      {external}
    </section>
  );
}

function StepsCard({ current, dock }: { readonly current: number; readonly dock: ReactNode }) {
  return (
    <section className="mod" aria-labelledby="fp-m-steps">
      <h2 className="mod-title" id="fp-m-steps">
        {t('Что дальше')}
      </h2>
      <ol className="fp-m-steps">
        {STEPS.map((step, index) => (
          <li key={step} aria-current={index === current ? 'step' : undefined}>
            {step}
          </li>
        ))}
      </ol>
      {dock}
    </section>
  );
}

function NextCard({
  next,
  position,
}: {
  readonly next: FootprintRiskItem;
  readonly position: string;
}) {
  return (
    <section className="mod" aria-labelledby="fp-m-next">
      <h2 className="mod-title" id="fp-m-next">
        {t('Следующая находка')}
      </h2>
      <p className="fp-m-note">{[next.title, next.levelLabel].filter(Boolean).join(' · ')}</p>
      <Link className="fp-m-open btn is-quiet" to={buildNodePath('f03b', { findingId: next.id })}>
        {t('Открыть находку {position}', { position })}
      </Link>
    </section>
  );
}

/** g08f: находка и письмо слева, шаги и следующая находка справа; на 390 — одной колонкой. */
export function FindingCards(props: FindingCardsProps) {
  const { item, next, mobile } = props;
  return (
    <>
      <div className="fp-vcard">
        <div>
          <FindingHead {...props} />
          <LetterCard {...props} />
        </div>
        <div>
          <StepsCard current={removalDock(item) === 'request' ? 0 : 2} dock={props.dock} />
          {next ? <NextCard next={next} position={props.nextPosition} /> : null}
        </div>
      </div>
      {mobile ? (
        <div className="fp-m-pin">
          <CopyButton onCopy={props.onCopy} />
        </div>
      ) : null}
    </>
  );
}
