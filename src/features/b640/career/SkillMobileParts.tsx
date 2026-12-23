import { t } from '../../../../shared/i18n/t';
import { useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MobileSheet } from '../apply/MobileSheet';
import { Button, Icon, Link } from '../kit';
import { useScreenActive } from '../kit/screenActive';
import { buildNodePath } from '../routes';
import type { QuestionPosition } from './skillCheckModel';

/* Блоки проверки навыков на 390 (макет career-skills). */

export function ProgressHead({ position }: { readonly position: QuestionPosition }) {
  const count = t('Вопрос {number} из {total}', { number: position.number, total: position.total });
  return (
    <>
      <div className="skm-prog">
        <span>{position.label}</span>
        <span>{count}</span>
      </div>
      {/* Нативный progress: атрибут style в кабинете запрещён. */}
      <progress
        className="skm-bar"
        max={position.total}
        value={position.number}
        aria-label={count}
      />
    </>
  );
}

export function EvaluatingCard() {
  return (
    <div className="skm-card skm-wait" role="status" aria-busy="true">
      <p>{t('Оцениваем ответ')}</p>
      <span aria-hidden="true" />
      <span aria-hidden="true" />
      <span aria-hidden="true" />
    </div>
  );
}

export function FailedCard(props: { readonly busy: boolean; readonly onRetry: () => void }) {
  return (
    <div className="skm-card skm-err" role="alert">
      <Icon name="warn" />
      <p>{t('Оценка не получилась.')}</p>
      <Button busy={props.busy} onClick={props.onRetry}>
        {t('Повторить')}
      </Button>
    </div>
  );
}

/** Тёмная строка результата с одним действием на месте. */
export function SkillToast(props: {
  readonly text: string;
  readonly action?: string;
  readonly onAction?: () => void;
}) {
  return (
    <div className="skm-toast" role="status">
      <span>{props.text}</span>
      {props.action ? (
        <button className="btn is-quiet" type="button" onClick={props.onAction}>
          {props.action}
        </button>
      ) : null}
    </div>
  );
}

/** Роль проверить нельзя (или требования ещё собираются): карточка с одним переходом. */
export function BlockedCard(props: {
  readonly title: string;
  readonly action?: string;
  readonly busy?: boolean;
}) {
  return (
    <section
      className="skm-card skm-state"
      aria-labelledby="sk-blocked"
      aria-busy={props.busy || undefined}
    >
      <h2 id="sk-blocked">{props.title}</h2>
      {props.action ? (
        <Link className="btn" to={`${buildNodePath('s09')}?pick=1`}>
          {props.action}
        </Link>
      ) : null}
    </section>
  );
}

/** «Ещё» в шапке вместо колокольчика и консультанта: лист с «Продолжить позже». */
export function LaterMenu(props: { readonly title: string; readonly onLater: () => void }) {
  const active = useScreenActive();
  const anchor = useRef<HTMLSpanElement>(null);
  const [topbar, setTopbar] = useState<HTMLElement | null>(null);
  const [open, setOpen] = useState(false);
  useLayoutEffect(() => {
    const root = anchor.current?.closest<HTMLElement>('.b640');
    setTopbar(root?.querySelector<HTMLElement>('.topbar') ?? null);
  }, []);
  const button = (
    <div className="mob-acts skm-head-acts">
      <button
        className="icon-btn"
        type="button"
        aria-label={t('Ещё')}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <Icon name="more" />
      </button>
    </div>
  );
  return (
    <>
      <span ref={anchor} hidden />
      {topbar && active ? createPortal(button, topbar) : null}
      {open && active ? (
        <MobileSheet open title={props.title} onClose={() => setOpen(false)}>
          <button className="btn skm-sheet-row" type="button" onClick={props.onLater}>
            {t('Продолжить позже')}
          </button>
        </MobileSheet>
      ) : null}
    </>
  );
}
