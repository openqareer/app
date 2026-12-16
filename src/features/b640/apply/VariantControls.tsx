import { t } from '../../../../shared/i18n/t';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  VARIANT_WISH_CHIPS,
  VARIANT_WISH_LABELS,
  VARIANT_WISH_MAX_LENGTH,
  type VariantWishChip,
} from '../../../../shared/textVariants';
import { Button, Icon, StatusLine, useIsMobile } from '../kit';
import type { LetterVariantsState } from './useLetterVariants';
import { useStateCopy } from './wide/useStateCopy';

/** То, что нужно кнопке и листанию: у письма и у поста (B694) одно и то же. */
export type VariantControlsState = Pick<
  LetterVariantsState,
  | 'total'
  | 'index'
  | 'locked'
  | 'select'
  | 'remaining'
  | 'wishOpen'
  | 'setWishOpen'
  | 'busy'
  | 'error'
  | 'create'
>;

/** Листание вариантов «‹ 2 из 3 ›»; у единственного текста листать нечего. */
export function VariantSwitch({
  variants,
  label = t('Варианты письма'),
}: {
  readonly variants: VariantControlsState;
  readonly label?: string;
}) {
  if (variants.total < 2) return null;
  const { index, total } = variants;
  return (
    <div className="var-sw" role="group" aria-label={label}>
      <button
        className="icon-btn"
        type="button"
        aria-label={t('Предыдущий вариант')}
        disabled={variants.locked || index === 0}
        onClick={() => variants.select(index - 1)}
      >
        <Icon name="left" />
      </button>
      <span className="num">{t('{done} из {total}', { done: index + 1, total })}</span>
      <button
        className="icon-btn"
        type="button"
        aria-label={t('Следующий вариант')}
        disabled={variants.locked || index >= total - 1}
        onClick={() => variants.select(index + 1)}
      >
        <Icon name="right" />
      </button>
    </div>
  );
}

interface WishProps {
  readonly popId: string;
  readonly variants: VariantControlsState;
  /** Лист «Что поменять» окна отклика на 390 (g06z): свои подписи, действие обводкой. */
  readonly phoneWish?: boolean;
  /** Счётчик под своим пожеланием (g31n, LinkedIn). */
  readonly counter?: boolean;
}

interface ChipsProps {
  readonly labelledBy: string;
  readonly chips: readonly VariantWishChip[];
  readonly onToggle: (chip: VariantWishChip) => void;
}

function WishChips({ labelledBy, chips, onToggle }: ChipsProps) {
  return (
    <div className="chips va-pop-chips" role="group" aria-labelledby={labelledBy}>
      {VARIANT_WISH_CHIPS.map((chip) => (
        <button
          className="chip"
          type="button"
          key={chip}
          aria-pressed={chips.includes(chip)}
          onClick={() => onToggle(chip)}
        >
          {VARIANT_WISH_LABELS[chip]}
        </button>
      ))}
    </div>
  );
}

/**
 * Фокус при открытии уходит во всплывашку; Esc и нажатие мимо неё закрывают.
 * Нажатие по кнопке, которая её открыла, закрывает сама кнопка.
 */
function usePopFocus(onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    ref.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      close.current();
    };
    const onPointer = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (!target || ref.current?.contains(target)) return;
      if ((target as Element).closest?.('[aria-haspopup="dialog"]')) return;
      close.current();
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, []);
  return ref;
}

/** Своё пожелание; счётчик под полем — только у LinkedIn (g31n). */
function OwnWish({
  id,
  value,
  placeholder,
  counter,
  onChange,
}: {
  readonly id: string;
  readonly value: string;
  readonly placeholder: string;
  readonly counter?: boolean;
  readonly onChange: (next: string) => void;
}) {
  return (
    <div className="va-pop-f">
      <label className="va-pop-l" htmlFor={id}>
        {t('Своё пожелание')}
      </label>
      <textarea
        className="alt-wish"
        id={id}
        rows={2}
        maxLength={VARIANT_WISH_MAX_LENGTH}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
      {counter ? (
        <span className="s num">
          {t('{count} из {VARIANT_WISH_MAX_LENGTH}', { count: value.length, VARIANT_WISH_MAX_LENGTH })}
        </span>
      ) : null}
    </div>
  );
}

/** «Что поменять»: чипы и своё пожелание к другому варианту. */
export function WishPop({ popId, variants, phoneWish, counter }: WishProps) {
  const phone = useStateCopy() && phoneWish === true;
  const [chips, setChips] = useState<readonly VariantWishChip[]>([]);
  const [text, setText] = useState('');
  const ref = usePopFocus(() => variants.setWishOpen(false));
  const toggle = (chip: VariantWishChip) =>
    setChips(chips.includes(chip) ? chips.filter((item) => item !== chip) : [...chips, chip]);
  return (
    <div
      // Счётчик бывает только у LinkedIn: по своему классу его лист на 390 находит свои правила.
      className={['va-pop', phone ? 'ap-wish' : '', counter ? 'li2-wish' : '']
        .filter(Boolean)
        .join(' ')}
      id={popId}
      ref={ref}
      role="dialog"
      aria-labelledby={`${popId}-t`}
      tabIndex={-1}
    >
      <h3 className="va-pop-t" id={`${popId}-t`}>
        {t('Что поменять')}
      </h3>
      <WishChips labelledBy={`${popId}-t`} chips={chips} onToggle={toggle} />
      <OwnWish
        id={`${popId}-w`}
        value={text}
        placeholder={phone ? t('Например, упомянуть 1С:ERP') : t('Например, начать с результата')}
        counter={counter}
        onChange={setText}
      />
      {variants.error ? <StatusLine state="err" text={variants.error} /> : null}
      <div className="va-pop-foot">
        <Button
          variant={phone ? undefined : 'primary'}
          busy={variants.busy}
          onClick={() => variants.create({ chips, text: text.trim() })}
        >
          {phone ? t('Сделать вариант') : t('Переписать с ИИ')}
        </Button>
        <Button onClick={() => variants.setWishOpen(false)}>{t('Отмена')}</Button>
      </div>
    </div>
  );
}

/** Кнопка «Переписать с ИИ · N» со всплывашкой пожелания. Вариантов не осталось — кнопки нет. */
export function VariantButton({
  variants,
  className = 'btn',
  label,
  phoneWish,
  counter,
}: {
  readonly variants: VariantControlsState;
  readonly phoneWish?: boolean;
  readonly counter?: boolean;
  /** На ленте a05 кнопка — строчное действие `row-act`, как в макете. */
  readonly className?: string;
  /** Своя подпись без значка и счётчика (g06s «Что поменять»). */
  readonly label?: string;
}) {
  const popId = useId();
  const mobile = useIsMobile();
  const button = useRef<HTMLButtonElement>(null);
  const [cabinet, setCabinet] = useState<Element | null>(null);
  const open = variants.wishOpen;
  const wasOpen = useRef(open);
  // Закрыли всплывашку — фокус возвращается на кнопку, которая её открыла.
  useEffect(() => {
    if (wasOpen.current && !open) button.current?.focus();
    wasOpen.current = open;
  }, [open]);
  if (variants.remaining <= 0) return null;
  const pop = open ? (
    <WishPop popId={popId} variants={variants} phoneWish={phoneWish} counter={counter} />
  ) : null;
  // На 390 лист встаёт в корень кабинета: внутри закреплённой полосы его закрыло бы затемнение.
  const root = mobile ? cabinet : null;
  return (
    <span className="va-popwrap" ref={(element) => setCabinet(element?.closest('.b640') ?? null)}>
      <button
        ref={button}
        className={className}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={variants.wishOpen}
        aria-controls={popId}
        onClick={() => variants.setWishOpen(!variants.wishOpen)}
      >
        {label ?? (
          <>
            <Icon name="refresh" />
            {t('Переписать с ИИ')} · <span className="num">{variants.remaining}</span>
          </>
        )}
      </button>
      {pop && root ? createPortal(pop, root) : pop}
    </span>
  );
}
