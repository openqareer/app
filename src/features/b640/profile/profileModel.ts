import { isRussianInterface } from '../../../../shared/i18n/dates';
import { t } from '../../../../shared/i18n/t';
import { displayYear } from '../../resume/experienceDate';
import type {
  ResumeDraft,
  ResumeExperienceInput,
  ResumeLanguageInput,
  ResumeStudioView,
} from '../../resume/resumeTypes';
import { buildNodePath } from '../routes';
import { teamSizeFromWorkplaceText } from '../../../../shared/workplaceTeamSize';
import { languageNameRu } from '../../../../shared/languageNames';

/** Текст факта по его id: результаты места работы хранятся ссылками на факты. */
export function statementsOf(view: ResumeStudioView): ReadonlyMap<string, string> {
  return new Map(
    (view.projection?.evidenceSnapshot ?? []).map((item) => [item.memoryId, item.statement]),
  );
}

/**
 * Текст пунктов для экрана профиля и формы правки места: всё, что есть в черновике, подтверждено
 * оно или нет (отклонённые человеком сервер не отдаёт). Документ строится из `statementsOf`.
 */
export function draftStatementsOf(view: ResumeStudioView): ReadonlyMap<string, string> {
  const own = view.draftStatements;
  return own ? new Map(own.map((item) => [item.memoryId, item.statement])) : statementsOf(view);
}

export function yearsRange(
  start: string | undefined,
  end: string | undefined,
  current: boolean,
): string {
  const from = displayYear(start);
  const to = current ? t('сейчас') : displayYear(end);
  if (from && to && from !== to) return `${from} — ${to}`;
  return from || to;
}

/** «2021 — сейчас», «2018 — 2021»; один год — без тире. */
export function periodLabel(entry: ResumeExperienceInput): string {
  return yearsRange(entry.startDate, entry.endDate, entry.current);
}

export function teamLabel(teamSize: number | undefined): string | null {
  return teamSize && teamSize > 0 ? t('{teamSize, plural, one {# человек} few {# человека} many {# человек} other {# человека}}', { teamSize }) : null;
}

export interface JobRow {
  readonly id: string;
  readonly title: string;
  readonly employer: string;
  readonly period: string;
  readonly team: string | null;
  readonly teamSize: number | null;
  readonly results: readonly string[];
  readonly stack: string;
  readonly editPath: string;
}

export function jobRow(
  entry: ResumeExperienceInput,
  statements: ReadonlyMap<string, string>,
): JobRow {
  return {
    id: entry.id,
    title: entry.title?.trim() || t('Должность не указана'),
    employer: entry.employer?.trim() ?? '',
    period: periodLabel(entry),
    team: teamLabel(entry.teamSize),
    teamSize: entry.teamSize ?? null,
    results: entry.bulletMemoryIds.flatMap((id) => {
      const text = statements.get(id)?.trim();
      return text ? [text] : [];
    }),
    stack: (entry.skills ?? []).join(', '),
    editPath: buildNodePath('p07', { entryId: entry.id }),
  };
}

/** «О себе» по строкам файла: пустые строки не считаются, переносы не сворачиваются в один абзац. */
export function aboutLines(about: string): readonly string[] {
  return about
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter(Boolean);
}

/** «12 лет · 5 мест»: стаж от первого года начала до последнего года работы. */
export function experienceSummary(experience: readonly ResumeExperienceInput[], now: Date): string {
  if (experience.length === 0) return '';
  const places = t('{count, plural, one {# место} few {# места} many {# мест} other {# места}}', { count: experience.length });
  const starts = experience.map((entry) => Number(displayYear(entry.startDate))).filter(Boolean);
  const ends = experience
    .map((entry) => (entry.current ? now.getFullYear() : Number(displayYear(entry.endDate))))
    .filter(Boolean);
  const years = starts.length && ends.length ? Math.max(...ends) - Math.min(...starts) : 0;
  return years > 0 ? `${t('{years, plural, one {# год} few {# года} many {# лет} other {# года}}', { years })} · ${places}` : places;
}

/** Строка под именем: «Руководитель группы разработки»; город — своей строкой (B641, s01g). */
export function headLine(draft: ResumeDraft): string {
  return draft.candidate.headline?.trim() ?? '';
}

export interface RecordRow {
  readonly id: string;
  readonly title: string;
  readonly sub: string;
  /** Адрес правки записи, если она правится. */
  readonly href?: string;
}

function record(
  id: string,
  title: string | undefined,
  parts: readonly (string | undefined)[],
): RecordRow[] {
  const name = title?.trim();
  if (!name) return [];
  const sub = parts
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' · ');
  return [{ id, title: name, sub }];
}

export interface RecordRows {
  readonly education: readonly RecordRow[];
  readonly courses: readonly RecordRow[];
  readonly projects: readonly RecordRow[];
  readonly recommendations: readonly RecordRow[];
}

/** Разделы-списки профиля: заголовок записи и одна строка подписи. */
export function recordRows(draft: ResumeDraft): RecordRows {
  return {
    education: draft.education.flatMap((item) =>
      record(item.id, item.institution, [
        item.qualification,
        yearsRange(item.startDate, item.endDate, false),
      ]).map((row) => ({ ...row, href: buildNodePath('p07c', { entryId: item.id }) })),
    ),
    courses: [
      ...(draft.courses ?? []).flatMap((item) =>
        record(item.id, item.name, [
          item.provider ?? item.institution,
          item.year ? String(item.year) : undefined,
        ]),
      ),
      ...(draft.certifications ?? []).flatMap((item) =>
        record(item.id, item.name, [item.issuer, displayYear(item.issuedAt)]),
      ),
    ],
    projects: (draft.projects ?? []).flatMap((item) =>
      record(item.id, item.name, [
        item.employer,
        yearsRange(item.startDate, item.endDate, item.current ?? false),
      ]),
    ),
    recommendations: (draft.recommendations ?? []).flatMap((item) => {
      const who = [item.recommender ?? item.author, item.role ?? item.position, item.organization]
        .map((part) => part?.trim())
        .filter(Boolean)
        .join(', ');
      return record(item.id, who, [item.text ? t('«{employer}»', { employer: item.text.trim() }) : undefined]);
    }),
  };
}

const CEFR_STEPS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;

export interface LanguageRow {
  readonly id: string;
  readonly name: string;
  readonly level: string | null;
  /** Сколько из шести делений шкалы закрашено. */
  readonly filled: number;
}

export function languageRow(language: ResumeLanguageInput): LanguageRow | null {
  const name = language.name?.trim() ? languageNameRu(language.name) : '';
  if (!name) return null;
  const step = language.cefr ? CEFR_STEPS.indexOf(language.cefr) + 1 : 0;
  return { id: language.id, name, level: language.cefr ?? null, filled: step };
}

export const LANGUAGE_SCALE_STEPS = CEFR_STEPS.length;

/** Длинный список: первые записи на виду, остальные — под «Ещё N». */
export function splitVisible<T>(items: readonly T[], visible: number): { shown: T[]; rest: T[] } {
  return { shown: items.slice(0, visible), rest: items.slice(visible) };
}

/** «английский (свободно)» → «английский»: уровень, записанный в скобках, живёт в списке языков, не в строке. */
const withoutLevel = (name: string): string => name.replace(/\s*\([^)]*\)\s*$/u, '').trim() || name;

/** Русский пишет язык внутри строки со строчной буквы, английский всегда с заглавной. */
const languageInLine = (name: string): string =>
  isRussianInterface() ? name.toLocaleLowerCase('ru') : name;

const mentionsTeam = (result: string): boolean =>
  /команд|\bteam\b|équipe|equipo|equipe/iu.test(result);

/**
 * Этот размер команды человек уже написал сам, на каком бы языке ни писал. Сверяется число:
 * «Собрал команду» размера не называет, а «Команда 40 человек» и «Team of 40 people» — одно и то же.
 */
function namesTeamSize(result: string, size: number): boolean {
  if (teamSizeFromWorkplaceText(result) === size) return true;
  return mentionsTeam(result) && new RegExp(`(?<!\\d)${size}(?!\\d)`, 'u').test(result);
}

/** Строка «Команда 40 человек» под местом работы; `null` — размера нет или он уже в результатах. */
export function teamLineOf(job: JobRow): string | null {
  if (!job.team || !job.teamSize) return null;
  const size = job.teamSize;
  return job.results.some((result) => namesTeamSize(result, size))
    ? null
    : t('Команда {team}', { team: job.team });
}

/** На 1440 по-русски строку прячет любое упоминание команды: так утверждён макет. */
export const toldAboutTeam = (job: JobRow): boolean =>
  isRussianInterface() && job.results.some(mentionsTeam);

/** «Русский и английский»: языки из профиля одной строкой, без уровней. */
export function languagesLine(draft: ResumeDraft): string | null {
  const names = (draft.languages ?? [])
    .map(languageRow)
    .flatMap((row) => (row ? [languageInLine(withoutLevel(row.name))] : []));
  if (names.length === 0) return null;
  const line = names.length === 1 ? names[0] : t('{names} и {last}', { names: names.slice(0, -1).join(', '), last: names.at(-1) ?? '' });
  return line.charAt(0).toLocaleUpperCase('ru') + line.slice(1);
}
