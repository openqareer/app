import {
  HH_RESUMES_MAX,
  hhPeriodsKept,
  hhPlacesSingle,
  hhSectionsRead,
  type HhResumeContent,
  type HhResumeCopy,
  type HhResumeEdit,
  type HhResumeSections,
  type HhResumeSummary,
} from '../../../../../shared/hhCandidateSession';
import type { HhResumeItem } from '../../../connections/hhSessionPoll';
import type {
  HhCopyReport,
  HhResumeEditInput,
  HhResumeEditReport,
  HhSessionRead,
} from './hhDesktop';
import { desktopFailureCode } from './hhSendModel';
import { canApply, editInput } from './useHhResumeApply';

/**
 * B787: резюме под вакансию. Копия выбранного резюме сразу скрывается от всех — это подтверждает
 * заново загруженная страница hh.ru — и только потом заполняется правками из подтверждённого профиля.
 * Не скрылась — копия удаляется. Начатое хранится за вакансией: повтор продолжает ту же копию.
 */
export interface HiddenCopyDeps {
  readonly readList: () => Promise<HhSessionRead>;
  readonly readContent: (item: HhResumeItem) => Promise<HhResumeContent>;
  readonly copy: (sourceId: string, knownIds: readonly string[]) => Promise<HhCopyReport>;
  readonly hide: (copyId: string, knownIds: readonly string[]) => Promise<HhCopyReport>;
  /** Публикует скрытый черновик копии в окне hh.ru; видимость сверяется до и после. */
  readonly publish: (copyId: string, knownIds: readonly string[]) => Promise<HhCopyReport>;
  readonly remove: (copyId: string, knownIds: readonly string[]) => Promise<HhCopyReport>;
  readonly edit: (input: HhResumeEditInput) => Promise<HhResumeEditReport>;
  readonly saveCopy: (copy: HhResumeCopy | null) => Promise<unknown>;
  /** Сохраняет прочитанное и выбирает копию для вакансии. */
  readonly choose: (
    list: readonly HhResumeItem[],
    content: HhResumeContent,
    others?: readonly HhResumeContent[],
  ) => Promise<unknown>;
  readonly edits: () => Promise<readonly HhResumeEdit[]>;
  readonly pause: () => Promise<void>;
}

export interface HiddenCopyInput {
  readonly source: HhResumeSummary;
  readonly vacancyTitle: string;
  readonly started?: HhResumeCopy | undefined;
}

export type HiddenCopyStep =
  | { readonly kind: 'copying' }
  | { readonly kind: 'hiding' }
  | { readonly kind: 'filling'; readonly done: number; readonly total: number };
export type HiddenCopyResult =
  { readonly ok: true; readonly copyId: string } | { readonly ok: false; readonly code: string };

/** Заголовок карточки без названия в списке hh.ru. */
const UNTITLED = 'Резюме hh.ru';
const TITLE_MAX = 100;
/** Копии ещё нет: окно hh.ru до «Дублировать» не дошло. */
const BEFORE_COPY: ReadonlySet<string> = new Set([
  'limit_reached',
  'not_signed_in',
  'hh_busy',
  'source_missing',
  'source_ambiguous',
  'menu_missing',
  'menu_unexpected',
  'menu_timeout',
]);

class Stop extends Error {}

function stop(code: string): never {
  throw new Stop(code);
}

async function report(run: () => Promise<HhCopyReport>): Promise<HhCopyReport> {
  try {
    return await run();
  } catch (reason: unknown) {
    return { outcome: 'failed', failureCode: desktopFailureCode(reason) };
  }
}

async function listOf(deps: HiddenCopyDeps): Promise<readonly HhResumeItem[]> {
  const list = await deps.readList();
  if (list.kind === 'signed_out') return stop('not_signed_in');
  return list.kind === 'ready' ? list.resumes : [];
}

/** Появившееся после начала резюме — копия, если оно одно и называется как исходное. */
function appeared(
  list: readonly HhResumeItem[],
  started: HhResumeCopy,
  source: HhResumeSummary,
): string | null {
  const fresh = list.filter((item) => !started.knownIds.includes(item.id));
  if (fresh.length === 0) return null;
  const [only] = fresh;
  const named = only && (only.title === source.title || only.title === UNTITLED);
  return fresh.length === 1 && named ? only.id : stop('copy_ambiguous');
}

/** Число мест, только когда видны все. */
function wholeCount(content: HhResumeContent | null): number | undefined {
  return content?.sections?.placesComplete === true ? content.sections.places.length : undefined;
}

/** В исходном уже две версии места — копию не заводим. Отдаёт, сколько в нём мест. */
async function cleanSource(
  deps: HiddenCopyDeps,
  source: HhResumeSummary,
  list: readonly HhResumeItem[],
): Promise<number | undefined> {
  const listed = list.find((entry) => entry.id === source.id);
  if (!listed) return undefined;
  // Не прочиталось — не доказательство: копию проверит чтение до правок.
  const original = await deps.readContent(listed).catch(() => null);
  if (original?.sections && !hhPlacesSingle(original.sections.places)) stop('versions_ambiguous');
  return wholeCount(original);
}

/** Откуда взялась копия: вместо какой и почему. */
type Lineage = Pick<HhResumeCopy, 'replaces' | 'afterDamage'>;

function lineageOf({ replaces, afterDamage }: HhResumeCopy): Lineage {
  return { ...(replaces ? { replaces } : {}), ...(afterDamage ? { afterDamage } : {}) };
}

async function newCopy(
  deps: HiddenCopyDeps,
  source: HhResumeSummary,
  list: readonly HhResumeItem[],
  lineage: Lineage = {},
): Promise<HhResumeCopy> {
  if (!list.some((item) => item.id === source.id)) stop('source_missing');
  if (list.length >= HH_RESUMES_MAX) stop('limit_reached');
  const sourcePlaces = await cleanSource(deps, source, list);
  const started: HhResumeCopy = {
    sourceId: source.id,
    knownIds: list.map((item) => item.id),
    stage: 'creating',
    ...lineage,
    ...(sourcePlaces === undefined ? {} : { sourcePlaces }),
  };
  await deps.saveCopy(started);
  const made = await report(() => deps.copy(source.id, started.knownIds));
  const code = made.failureCode ?? 'copy_unconfirmed';
  if (made.outcome === 'copied' && made.copyId) return { ...started, copyId: made.copyId };
  // Нажатие могло дойти до hh.ru и при коде «до копии» (страница сменилась после нажатия):
  // копию ищем в списке, второй раз не нажимаем. Список не прочитался — начатое не забываем.
  const after = await listOf(deps).catch(() => null);
  const found = after ? appeared(after, started, source) : null;
  if (found) return { ...started, copyId: found };
  if (after && BEFORE_COPY.has(code)) await deps.saveCopy(null);
  return stop(code);
}

/** Копия по своей странице; черновик так не читается, а непрочитанная — не доказательство. */
async function pageOfCopy(deps: HiddenCopyDeps, copyId: string): Promise<HhResumeContent | null> {
  const listed = (await listOf(deps)).find((entry) => entry.id === copyId);
  if (listed?.draft) return null;
  const direct = { id: copyId, title: UNTITLED, url: `https://hh.ru/resume/${copyId}` };
  return deps.readContent(listed ?? direct).catch(() => null);
}

type Flaw = 'damaged' | 'outdated';

/**
 * B868: чем начатая копия не годится — двумя версиями одного места или тем, что в исходном
 * с тех пор другое число мест. Исправленная вручную снова годится.
 */
async function flawOf(
  deps: HiddenCopyDeps,
  copy: Owned,
  source: HhResumeSummary,
): Promise<Flaw | null> {
  const content = await pageOfCopy(deps, copy.copyId);
  if (content?.sections && !hhPlacesSingle(content.sections.places)) return 'damaged';
  const now = wholeCount(await readSource(deps, source).catch(() => null));
  // У копии, начатой раньше, число мест исходного не записано: сверяем с ней самой.
  const then = copy.sourcePlaces ?? wholeCount(content);
  return now !== undefined && then !== undefined && now !== then ? 'outdated' : null;
}

/**
 * B868: такой копией не откликаемся и в неё не пишем — из того же исходного делается новая,
 * сама она остаётся на hh.ru как есть. Чистая вместо испорченной делается один раз.
 */
async function replacement(
  deps: HiddenCopyDeps,
  old: Owned,
  source: HhResumeSummary,
  flaw: Flaw,
): Promise<HhResumeCopy> {
  if (flaw === 'damaged' && old.afterDamage) stop('versions_ambiguous');
  const lineage: Lineage = {
    replaces: old.copyId,
    ...(flaw === 'damaged' ? { afterDamage: true } : {}),
  };
  return newCopy(deps, source, await listOf(deps), lineage);
}

/** Копия, начатая раньше, или новая. */
async function ownCopy(
  deps: HiddenCopyDeps,
  { source, started }: HiddenCopyInput,
): Promise<HhResumeCopy> {
  if (started?.copyId) {
    const owned: Owned = { ...started, copyId: started.copyId };
    const origin = await originOf(deps, owned, source);
    const flaw = await flawOf(deps, owned, origin);
    return flaw ? replacement(deps, owned, origin, flaw) : owned;
  }
  const list = await listOf(deps);
  // Начатую копию ищем по её исходному резюме, даже если теперь выбрано другое.
  const origin = started ? (list.find((item) => item.id === started.sourceId) ?? source) : source;
  const found = started ? appeared(list, started, origin) : null;
  if (found && started) return { ...started, copyId: found };
  return newCopy(deps, source, list, started?.sourceId === source.id ? lineageOf(started) : {});
}

type Owned = HhResumeCopy & { readonly copyId: string };

/** Резюме, из которого копия сделана: выбранным сейчас может быть другое. */
async function originOf(
  deps: HiddenCopyDeps,
  copy: Owned,
  chosen: HhResumeSummary,
): Promise<HhResumeSummary> {
  if (copy.sourceId === chosen.id) return chosen;
  const listed = (await listOf(deps)).find((entry) => entry.id === copy.sourceId);
  return { id: copy.sourceId, title: listed?.title ?? '' };
}

/** Не скрылась с двух попыток — копия удаляется; удалённой считается та, которой нет в списке. */
async function hidden(deps: HiddenCopyDeps, copy: Owned): Promise<void> {
  let code = '';
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const result = await report(() => deps.hide(copy.copyId, copy.knownIds));
    if (result.outcome === 'hidden') return;
    code = result.failureCode ?? 'visibility_unconfirmed';
    if (code === 'not_signed_in' || code === 'captcha') break;
  }
  await report(() => deps.remove(copy.copyId, copy.knownIds));
  const left = await listOf(deps).catch(() => null);
  // Пустой список после входа — это непрочитанный список, а не удалённая копия.
  if (!left || left.length === 0 || left.some((item) => item.id === copy.copyId)) {
    return stop(code === 'captcha' ? 'copy_left_captcha' : 'copy_left_visible');
  }
  await deps.saveCopy(null);
  return stop('copy_removed');
}

/**
 * Копия читается по своему адресу, даже если её нет в прочитанном списке: свёрнутый профиль
 * hh.ru показывает не все резюме, а id копии уже подтвердило её скрытие на hh.ru.
 */
async function readCopy(
  deps: HiddenCopyDeps,
  copyId: string,
  others: readonly HhResumeContent[] = [],
): Promise<HhResumeContent> {
  const list = await listOf(deps);
  const listed = list.find((entry) => entry.id === copyId);
  const item = listed ?? { id: copyId, title: UNTITLED, url: `https://hh.ru/resume/${copyId}` };
  const content = await deps.readContent(item).catch((reason: unknown) => {
    // Черновик hh.ru (не опубликован) по своему адресу открывает мастер нового резюме.
    if (listed?.draft) return stop('copy_is_draft');
    throw reason;
  });
  if (!hhSectionsRead(content.sections)) stop(listed ? 'copy_not_read' : 'copy_not_listed');
  const title = content.title.trim() || UNTITLED;
  await deps.choose(listed ? list : [...list, { ...item, title }], content, others);
  return content;
}

/** На hh.ru у резюме разные должности: без своей правки копия берёт должность вакансии. */
function inputsFor(
  copyId: string,
  edits: readonly HhResumeEdit[],
  content: HhResumeContent,
  input: HiddenCopyInput,
): HhResumeEditInput[] {
  const ready = edits.filter(canApply).flatMap((edit) => editInput(copyId, edit) ?? []);
  const title = input.vacancyTitle.trim().slice(0, TITLE_MAX);
  const titled = ready.some((edit) => edit.section === 'title');
  const same = content.title.trim() === input.source.title.trim() && title !== content.title.trim();
  const own: HhResumeEditInput[] =
    !titled && same && title
      ? [{ resumeId: copyId, section: 'title', text: title, skills: [] }]
      : [];
  return [
    ...own,
    ...ready.filter((edit) => edit.section === 'title'),
    ...ready.filter((edit) => edit.section !== 'title'),
  ];
}

/**
 * Черновик — карточка с пометкой в списке или копия, которой в списке нет и которая не читается
 * по своему адресу: список hh.ru в .app не всегда показывает черновик, а id копии подтверждён скрытием.
 */
async function isDraft(deps: HiddenCopyDeps, copyId: string): Promise<boolean> {
  const listed = (await listOf(deps)).find((entry) => entry.id === copyId);
  if (listed) return listed.draft === true;
  const direct = { id: copyId, title: UNTITLED, url: `https://hh.ru/resume/${copyId}` };
  return deps.readContent(direct).then(
    (content) => !hhSectionsRead(content.sections),
    () => true,
  );
}

/** Черновик копии публикуется в окне hh.ru только скрытым; иначе — остановка с кодом окна. */
async function publishDraft(deps: HiddenCopyDeps, copy: Owned): Promise<void> {
  const published = await report(() => deps.publish(copy.copyId, copy.knownIds));
  if (published.outcome !== 'published') stop(published.failureCode ?? 'publish_failed');
  await hidden(deps, copy);
}

/**
 * B787: «Дублировать» на hh.ru даёт неопубликованный черновик без должности. Должность — из правки
 * подтверждённого профиля или название вакансии; после неё видимость сверяется заново. Остался
 * черновиком — окно hh.ru публикует его скрытым (мастер профессии); не вышло — остановка.
 */
async function finishDraft(
  deps: HiddenCopyDeps,
  copy: Owned,
  input: HiddenCopyInput,
): Promise<boolean> {
  if (!(await isDraft(deps, copy.copyId))) return false;
  const proposed = (await deps.edits())
    .filter(canApply)
    .flatMap((edit) => editInput(copy.copyId, edit) ?? []);
  const vacancy = input.vacancyTitle.trim().slice(0, TITLE_MAX);
  const title =
    proposed.find((edit) => edit.section === 'title') ??
    (vacancy
      ? { resumeId: copy.copyId, section: 'title' as const, text: vacancy, skills: [] }
      : null);
  if (!title) return stop('copy_is_draft');
  const result = await deps.edit(title);
  if (result.outcome !== 'applied') stop(result.failureCode ?? 'edit_failed');
  await hidden(deps, copy);
  if (await isDraft(deps, copy.copyId)) await publishDraft(deps, copy);
  if (await isDraft(deps, copy.copyId)) stop('copy_needs_publish');
  return true;
}

async function fill(
  deps: HiddenCopyDeps,
  copy: Owned,
  input: HiddenCopyInput,
  onStep: (step: HiddenCopyStep) => void,
): Promise<void> {
  const titled = await finishDraft(deps, copy, input);
  const content = await readCopy(deps, copy.copyId);
  // Проверка стоит до правок: пока не видно, что версий по одной, в копию ничего не пишется.
  if (!hhPlacesSingle(content.sections?.places ?? [])) stop('versions_ambiguous');
  if (content.sections?.placesComplete === false) stop('copy_not_read');
  const all = inputsFor(copy.copyId, await deps.edits(), content, input);
  const queue = titled ? all.filter((edit) => edit.section !== 'title') : all;
  for (const [index, edit] of queue.entries()) {
    onStep({ kind: 'filling', done: index, total: queue.length });
    if (index > 0) await deps.pause();
    const result = await deps.edit(edit);
    if (result.outcome !== 'applied') stop(result.failureCode ?? 'edit_failed');
    // Сохранение должности hh.ru может опубликовать копию: видимость сверяется сразу.
    if (edit.section === 'title') await hidden(deps, copy);
  }
  onStep({ kind: 'filling', done: queue.length, total: queue.length });
  await hidden(deps, copy);
  // Исходное читается здесь же и сохраняется с копией: сервер сверяет число мест с ним.
  const original = await readSource(deps, input.source);
  const after = await readCopy(deps, copy.copyId, [original]);
  proven(after.sections, original.sections);
}

async function readSource(deps: HiddenCopyDeps, source: HhResumeSummary): Promise<HhResumeContent> {
  const listed = (await listOf(deps)).find((entry) => entry.id === source.id);
  const url = `https://hh.ru/resume/${source.id}`;
  return deps.readContent(listed ?? { ...source, url });
}

/**
 * B868: готова, только когда hh.ru показывает все места обоих резюме, в копии по одной
 * версии каждого, столько же, сколько в исходном, и с прежним сроком.
 */
function proven(copy: HhResumeSections | undefined, source: HhResumeSections | undefined): void {
  const places = copy?.places ?? [];
  if (!hhPlacesSingle(places)) stop('versions_ambiguous');
  if (copy?.placesComplete === false) stop('copy_not_read');
  if (!hhSectionsRead(source) || source.placesComplete === false) stop('source_not_read');
  else if (places.length !== source.places.length) stop('copy_not_read');
  else if (!hhPeriodsKept(places, source.places)) stop('end_date_lost');
}

async function run(
  deps: HiddenCopyDeps,
  input: HiddenCopyInput,
  onStep: (step: HiddenCopyStep) => void,
): Promise<string> {
  onStep({ kind: 'copying' });
  const made = await ownCopy(deps, input);
  const copyId = made.copyId ?? stop('copy_unconfirmed');
  // Правки и скрытие — только копии: оригиналы владельца (knownIds) не трогаются никогда.
  if (made.knownIds.includes(copyId) || copyId === made.sourceId) stop('not_a_copy');
  const copy: Owned = { ...made, copyId };
  onStep({ kind: 'hiding' });
  // Запись не удалась — копию всё равно скрываем: видимой она не остаётся.
  const [saved] = await Promise.allSettled([deps.saveCopy(copy)]);
  await hidden(deps, copy);
  if (saved.status === 'rejected') throw saved.reason;
  await deps.saveCopy({ ...copy, stage: 'hidden' });
  const source = await originOf(deps, copy, input.source);
  await fill(deps, copy, { ...input, source }, onStep);
  await deps.saveCopy({ ...copy, stage: 'ready' });
  return copyId;
}

export async function createHiddenCopy(
  deps: HiddenCopyDeps,
  input: HiddenCopyInput,
  onStep: (step: HiddenCopyStep) => void,
): Promise<HiddenCopyResult> {
  try {
    return { ok: true, copyId: await run(deps, input, onStep) };
  } catch (reason: unknown) {
    return {
      ok: false,
      code: reason instanceof Stop ? reason.message : desktopFailureCode(reason),
    };
  }
}
