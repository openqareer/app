import { useEffect, useState } from 'react';
import { pluralRu } from '../../../../shared/pluralRu';
import { getResumeStudio } from '../../resume/resumeApi';
import type { ResumeDraft } from '../../resume/resumeTypes';
import { languagesLine } from './profileModel';
import { chosenLanguages, withRoleLanguages } from './roleLanguages';
import { RoleLanguagesButton } from './RoleLanguagesButton';
import { roleResumeFromProfile } from './roleResume';
import { roleResumePages } from './roleResumeApi';
import type { RoleLanguagesState } from './useRoleLanguages';

const PAGES: [string, string, string] = ['страница', 'страницы', 'страниц'];

/** Число страниц PDF под роль: приходит после показа экрана, при сбое строки о страницах нет. */
function useRoleResumePages(title: string, chosen: readonly string[] | null): number | null {
  const [pages, setPages] = useState<number | null>(null);
  const key = JSON.stringify(chosen);
  useEffect(() => {
    let alive = true;
    setPages(null);
    getResumeStudio()
      .then((studio) => {
        const view = withRoleLanguages(studio, JSON.parse(key) as string[] | null);
        const resume = roleResumeFromProfile(view, title);
        return resume ? roleResumePages(resume) : null;
      })
      .then((count) => {
        if (alive) setPages(count);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [title, key]);
  return pages;
}

interface ResumeMetaProps {
  readonly title: string;
  readonly draft: ResumeDraft;
  readonly choices: RoleLanguagesState;
  readonly as: 'p' | 'small';
  readonly className?: string;
}

/** Строка под названием резюме: «Русский и английский · 2 страницы»; что неизвестно, не пишем. */
export function ResumeMeta({ title, draft, choices, as: Tag, className }: ResumeMetaProps) {
  const chosen = choices.items ? chosenLanguages(choices.items, title) : null;
  const count = useRoleResumePages(title, chosen);
  const pages = count === null ? null : pluralRu(count, PAGES);
  const view = withRoleLanguages({ draft } as Parameters<typeof withRoleLanguages>[0], chosen);
  const languages = choices.items && view.draft ? languagesLine(view.draft) : null;
  if (!languages && !pages) return null;
  const languagesNode = languages ? (
    <RoleLanguagesButton
      title={title}
      line={languages}
      draft={draft}
      chosen={chosen}
      onSave={choices.save}
    />
  ) : null;
  // B863: точка остаётся в конце строки языков и не начинает строку; страницы переходят вниз целиком.
  // B799: элементы одни и те же с числом страниц и без него, иначе кнопка пересоздаётся.
  const both = Boolean(languagesNode && pages);
  return (
    <Tag className={className}>
      <span className={both ? 'rr-meta' : undefined}>
        <span className={both ? 'rr-meta-l' : undefined}>
          {languagesNode}
          {both ? <span aria-hidden="true">·</span> : null}
        </span>
        {pages ? <span>{pages}</span> : null}
      </span>
    </Tag>
  );
}
