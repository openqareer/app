/**
 * B987: «Перезапустить» не обрывает отправку и не теряет набранный текст. Команды приложения и
 * запросы на сервер отмечаются здесь, перезапуск ждёт их конца.
 */

/** Команды, которые что-то отправляют или правят на площадке. Чтение можно прервать. */
const WRITING_COMMAND = /^(?:run_|ats_form_(?:fill|options|next|submit|code|outcome)$)/u;
/** За одной командой сразу идёт запись исхода: тишина короче этого — ещё не конец. */
const QUIET_MS = 400;
const NOT_TEXT = new Set([
  'button', 'checkbox', 'color', 'file', 'hidden', 'password', 'radio', 'range', 'reset', 'search', 'submit',
]);

type TextField = HTMLInputElement | HTMLTextAreaElement;

const running = new Set<Promise<unknown>>();
const edited = new Set<TextField>();
let isPlanned = false;

/** Перезапуск уже ждёт: новый автоотклик не берём. */
export const isRestartPlanned = (): boolean => isPlanned;
export const isWorkRunning = (): boolean => running.size > 0;

/** Перезапуск дождётся конца этой работы. */
export function finishBeforeRestart<T>(work: Promise<T>): Promise<T> {
  running.add(work);
  const done = () => void running.delete(work);
  work.then(done, done);
  return work;
}

export function trackCommand<T>(command: string, work: Promise<T>): Promise<T> {
  return WRITING_COMMAND.test(command) ? finishBeforeRestart(work) : work;
}

/** Запрос на запись: перезапуск его ждёт, а принятый сервером текст больше не «несохранённый». */
export function trackRequest<T extends { readonly ok: boolean } | null>(
  request: { readonly method?: string; readonly body?: string },
  work: Promise<T>,
): Promise<T> {
  if (/^(?:GET|HEAD)$/iu.test(request.method ?? 'GET')) return work;
  const body = request.body ?? '';
  const saved = work.then((answer) => {
    if (answer?.ok) forgetSaved(body);
    return answer;
  });
  return finishBeforeRestart(saved);
}

function forgetSaved(body: string): void {
  for (const field of edited) {
    if (body.includes(JSON.stringify(field.value.trim()).slice(1, -1))) edited.delete(field);
  }
}

function isTextField(target: EventTarget | null): target is TextField {
  if (target instanceof HTMLTextAreaElement) return true;
  return target instanceof HTMLInputElement && !NOT_TEXT.has(target.type) && target.getAttribute('role') !== 'combobox';
}

/** Помнит поля, где человек набирал текст; возвращает остановку. */
export function watchEditedText(root: Document = document): () => void {
  const onInput = ({ target }: Event) => {
    if (isTextField(target)) edited.add(target);
  };
  root.addEventListener('input', onInput, true);
  return () => {
    root.removeEventListener('input', onInput, true);
    edited.clear();
  };
}

function hasUnsavedText(): boolean {
  for (const field of edited) if (!field.isConnected) edited.delete(field);
  return [...edited].some((field) => field.value.trim() !== '');
}

const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

async function untilQuiet(): Promise<void> {
  await pause(QUIET_MS);
  while (running.size > 0) {
    await Promise.allSettled([...running]);
    await pause(QUIET_MS);
  }
}

/** Экраны, которые сохраняют сами, досохраняют сейчас: по уходу из поля и по уходу со страницы. */
function flushScreens(): void {
  if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  window.dispatchEvent(new Event('pagehide'));
}

/** `false` — остался текст, который никто не сохранил: перезапуск отменён, решает человек. */
export async function prepareRestart(mayLoseText: boolean): Promise<boolean> {
  isPlanned = true;
  flushScreens();
  await untilQuiet();
  if (mayLoseText || !hasUnsavedText()) return true;
  isPlanned = false;
  return false;
}

/** Перезапуск не состоялся: работа продолжается. */
export function cancelRestart(): void {
  isPlanned = false;
}
