import type { LinkedinDraft, LinkedinDraftStatus } from '../../../today/linkedinDraftApi';
import { formatDay } from '../format';
import { t } from '../../../../../shared/i18n/t';

export interface PublicationTag {
  readonly label: string;
  readonly className: string;
}

const tags = (): Readonly<Record<Exclude<LinkedinDraftStatus, 'rejected'>, PublicationTag>> => ({
  draft: { label: t('черновик'), className: 'tag part' },
  copied: { label: t('скопирован'), className: 'tag part' },
  approved: { label: t('в очереди'), className: 'tag' },
  published: { label: t('опубликован'), className: 'tag ok' },
});

/** Отклонённые черновики в списке не показываем. */
export function visibleDrafts(drafts: readonly LinkedinDraft[]): readonly LinkedinDraft[] {
  return drafts.filter((draft) => draft.status !== 'rejected');
}

export function draftTag(status: LinkedinDraftStatus): PublicationTag {
  const all = tags();
  return status === 'rejected' ? all.draft : all[status];
}

/** Дата строки: только когда опубликован; срока публикации у черновика и очереди в данных нет. */
export function draftDate(draft: LinkedinDraft): string | null {
  return draft.status === 'published' ? formatDay(draft.publishedAt) : null;
}

/** «3 поста»: число постов, к которым готов комментарий. */
export function postsCount(count: number): string {
  return t('{count, plural, one {# пост} few {# поста} many {# постов} other {# поста}}', {
    count,
  });
}

export function draftsOfKind(
  drafts: readonly LinkedinDraft[],
  kind: LinkedinDraft['kind'],
): readonly LinkedinDraft[] {
  return visibleDrafts(drafts).filter((draft) => draft.kind === kind);
}

/** Черновик, с которого начинается экран постов: первый, ещё не опубликованный. */
export function currentPostDraft(
  drafts: readonly LinkedinDraft[],
  preferredId?: string | null,
): LinkedinDraft | null {
  const open = draftsOfKind(drafts, 'post').filter(
    (draft) => draft.status === 'draft' || draft.status === 'copied',
  );
  // Пост из ссылки «Сегодня» (?post=id) — первым, иначе первый неопубликованный (B645 s03).
  return open.find((draft) => draft.id === preferredId) ?? open[0] ?? null;
}
