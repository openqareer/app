import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useScreenActive } from '../../../kit/screenActive';

/**
 * Макет g16 (390): действия экрана стоят в шапке вместо колокольчика и консультанта.
 * Без шапки (отдельный показ карточки) и у скрытого экрана остаются на месте.
 */
export function TopbarSlot({ children }: { readonly children: ReactNode }) {
  const anchor = useRef<HTMLSpanElement>(null);
  const [host, setHost] = useState<Element | null>(null);
  const active = useScreenActive();
  useLayoutEffect(() => {
    setHost(anchor.current?.closest('.b640')?.querySelector('.topbar .mob-acts') ?? null);
  }, []);
  return (
    <>
      <span ref={anchor} hidden />
      {host ? (active ? createPortal(children, host) : null) : children}
    </>
  );
}
