import { Icon } from '../kit/Icon';
import { useUpdateView } from './updateView';

const RING_RADIUS = 19;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

function Ring({ percent }: { readonly percent: number }) {
  const dash = `${((RING_LENGTH * percent) / 100).toFixed(1)} ${RING_LENGTH.toFixed(1)}`;
  return (
    <svg className="upd-ring" viewBox="0 0 44 44" aria-hidden="true">
      <circle cx="22" cy="22" r={RING_RADIUS} />
      <circle className="on" cx="22" cy="22" r={RING_RADIUS} strokeDasharray={dash} />
    </svg>
  );
}

/** B987, макеты a06–a09: значок над «Аккаунтом», пока есть новая версия приложения. */
export function UpdateRailButton() {
  const view = useUpdateView();
  if (!view) return null;
  const { kind, icon, tip, label, percent, isIconActive, onPress } = view;
  return (
    <div className="upd-wrap">
      {/* aria-disabled, а не disabled: подсказка открывается и по фокусу. */}
      <button
        type="button"
        className={`upd is-${kind}`}
        aria-label={label}
        aria-disabled={!isIconActive || undefined}
        onClick={isIconActive ? onPress : undefined}
      >
        {kind === 'downloading' ? <Ring percent={percent} /> : null}
        <Icon name={icon} />
        {kind === 'available' || kind === 'error' ? (
          <span className="upd-dot" aria-hidden="true" />
        ) : null}
      </button>
      <span className="upd-tip" role="tooltip" aria-hidden="true">
        {tip}
      </span>
    </div>
  );
}
