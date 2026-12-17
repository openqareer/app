import { t } from '../../../../shared/i18n/t';
import { displayYear } from '../../resume/experienceDate';
import type {
  ResumeAchievementInput,
  ResumeAchievementKind,
  ResumeDraft,
} from '../../resume/resumeTypes';
import type { RecordRow } from './profileModel';

/** Группа записей раздела: подзаголовок `h3.psec-sub` и строки. */
export interface AchievementGroup {
  readonly sub: string;
  readonly rows: readonly RecordRow[];
}

export interface AchievementGroups {
  /** «Награды и публикации». */
  readonly awards: readonly AchievementGroup[];
  /** «Организации и волонтёрство». */
  readonly orgs: readonly AchievementGroup[];
}

const LABEL: Readonly<Record<ResumeAchievementKind, string>> = {
  honor: t('Награды'),
  publication: t('Публикации и выступления'),
  patent: t('Патенты'),
  organization: t('Организации'),
  volunteering: t('Волонтёрство'),
  license: t('Водительские права'),
};

const AWARD_KINDS: readonly ResumeAchievementKind[] = ['honor', 'publication', 'patent', 'license'];
const ORG_KINDS: readonly ResumeAchievementKind[] = ['organization', 'volunteering'];
const OFFERED_LABEL: Partial<Readonly<Record<ResumeAchievementKind, string>>> = {
  publication: t({ id: 'resume.publications', message: 'Публикации' }),
};

/** Виды, которые макет предлагает строкой «Ещё можно добавить». */
const OFFERED_KINDS: readonly ResumeAchievementKind[] = ['patent', 'volunteering'];

function row(item: ResumeAchievementInput): RecordRow | null {
  const title = item.title?.trim();
  if (!title) return null;
  const year = item.date ? displayYear(item.date) : '';
  const sub = [item.issuer ?? item.role, year]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' · ');
  return { id: item.id, title, sub };
}

function rowsOf(draft: ResumeDraft, kind: ResumeAchievementKind): readonly RecordRow[] {
  return (draft.achievements ?? [])
    .filter((item) => item.kind === kind)
    .map(row)
    .filter((item): item is RecordRow => item !== null);
}

/**
 * Группы с записями. Пустой раздел показывает подзаголовки макета без строк — под каждым
 * «Не указано» (B645 s01); патенты и волонтёрство предлагает «Ещё можно добавить».
 */
function groups(draft: ResumeDraft, kinds: readonly ResumeAchievementKind[]): AchievementGroup[] {
  const all = kinds.map((kind) => ({ kind, sub: LABEL[kind], rows: rowsOf(draft, kind) }));
  const filled = all.filter((group) => group.rows.length > 0);
  const hidden = [...OFFERED_KINDS, 'license'];
  const shown = filled.length > 0 ? filled : all.filter((g) => !hidden.includes(g.kind));
  return shown.map(({ sub, rows }) => ({ sub, rows }));
}

/** Разделы «Награды и публикации» и «Организации и волонтёрство» по видам записей. */
export function achievementGroups(draft: ResumeDraft): AchievementGroups {
  return { awards: groups(draft, AWARD_KINDS), orgs: groups(draft, ORG_KINDS) };
}

/** «Ещё можно добавить: Патенты, Волонтёрство» — виды, которых в профиле нет. */
export function missingAchievementKinds(draft: ResumeDraft): readonly string[] {
  return OFFERED_KINDS.filter((kind) => rowsOf(draft, kind).length === 0).map(
    (kind) => LABEL[kind],
  );
}

/** «Добавить:» на 1440 (макет g08): патенты и публикации, которых в профиле нет. */
export function offeredAchievements(draft: ResumeDraft): readonly string[] {
  const kinds: readonly ResumeAchievementKind[] = ['patent', 'publication', 'license'];
  return kinds
    .filter((kind) => rowsOf(draft, kind).length === 0)
    .map((kind) => OFFERED_LABEL[kind] ?? LABEL[kind]);
}
