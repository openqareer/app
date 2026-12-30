import { StatusLine } from '../kit/ResultLine';
import { useUpdateView } from './updateView';

/** Экран с плашкой обновления: полоса там была бы второй. */
const OWN_PLATE = 's03';

/**
 * B987: о новой версии говорит значок в рейке. Полоса остаётся там, где нужны слова:
 * перезапуск ждёт отправку или не состоялся.
 */
export function UpdateReadyBanner({ node }: { readonly node: string | null }) {
  const view = useUpdateView();
  if (!view || node === OWN_PLATE) return null;
  const isWaiting = view.kind === 'ready' && view.button === null;
  const isRefused = view.kind === 'error' && view.isRestart;
  if (!isWaiting && !isRefused) return null;
  return (
    <div className="rimp">
      <StatusLine
        className="is-update"
        state={isRefused ? 'err' : 'wait'}
        text={view.text}
        action={
          view.button ? (
            <button type="button" className="btn is-quiet" onClick={view.onPress}>
              {view.button}
            </button>
          ) : null
        }
      />
    </div>
  );
}
